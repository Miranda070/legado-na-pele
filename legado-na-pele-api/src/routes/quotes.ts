import { Router } from "express";
import { randomUUID } from "crypto";
import rateLimit from "express-rate-limit";
import type { RowDataPacket } from "mysql2";
import { z } from "zod";
import { pool } from "../db";
import { QUOTE_STATUS } from "../lib/constants";
import { HttpError } from "../lib/errors";
import { deleteImage, publicUrl, saveImage } from "../lib/images";
import { requireAdmin } from "../middleware/auth";
import { asyncHandler } from "../middleware/error";
import { uploadReferences } from "../middleware/upload";

const router = Router();

interface QuoteRow extends RowDataPacket {
  id: string;
  name: string;
  whatsapp: string;
  style: string;
  body_part: string;
  size: string;
  description: string;
  status: string;
  created_at: Date;
}

interface RefRow extends RowDataPacket {
  quote_id: string;
  image_path: string;
}

// Limita spam no formulário público: 5 pedidos por hora por IP.
const createLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Você já enviou vários pedidos. Tente novamente mais tarde ou chame no WhatsApp." },
});

const createSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome.").max(100, "Nome muito longo."),
  whatsapp: z
    .string()
    .trim()
    .max(30, "WhatsApp inválido.")
    .refine((v) => {
      const digits = v.replace(/\D/g, "").length;
      return digits >= 10 && digits <= 13;
    }, "Informe um WhatsApp válido com DDD."),
  style: z.string().trim().min(1, "Escolha um estilo.").max(40),
  bodyPart: z.string().trim().min(1, "Escolha o local do corpo.").max(40),
  size: z.string().trim().min(1, "Escolha um tamanho.").max(60),
  description: z
    .string()
    .trim()
    .min(10, "Conte um pouco mais sobre a ideia.")
    .max(2000, "A descrição pode ter até 2000 caracteres."),
});

const idParam = z.object({ id: z.string().uuid("Identificador inválido.") });
const statusBody = z.object({
  status: z.enum(QUOTE_STATUS, { errorMap: () => ({ message: "Status inválido." }) }),
});

/** Público: recebe um pedido de orçamento (multipart, com até 3 referências). */
router.post(
  "/",
  createLimiter,
  uploadReferences,
  asyncHandler(async (req, res) => {
    const data = createSchema.parse(req.body);
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];

    const saved: string[] = [];
    try {
      for (const file of files) {
        saved.push(await saveImage(file.buffer, "references", 1400));
      }

      const id = randomUUID();
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        await conn.query(
          `INSERT INTO quotes (id, name, whatsapp, style, body_part, size, description, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'novo', ?)`,
          [id, data.name, data.whatsapp, data.style, data.bodyPart, data.size, data.description, new Date()]
        );
        for (const imagePath of saved) {
          await conn.query("INSERT INTO quote_references (quote_id, image_path) VALUES (?, ?)", [id, imagePath]);
        }
        await conn.commit();
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }

      res.status(201).json({ id });
    } catch (err) {
      await Promise.all(saved.map(deleteImage));
      throw err;
    }
  })
);

/** Admin: lista todos os pedidos (mais novos primeiro). */
router.get(
  "/",
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const [quotes] = await pool.query<QuoteRow[]>(
      `SELECT id, name, whatsapp, style, body_part, size, description, status, created_at
       FROM quotes ORDER BY created_at DESC`
    );

    const refsByQuote = new Map<string, string[]>();
    if (quotes.length > 0) {
      const [refs] = await pool.query<RefRow[]>(
        "SELECT quote_id, image_path FROM quote_references WHERE quote_id IN (?) ORDER BY id",
        [quotes.map((q) => q.id)]
      );
      for (const r of refs) {
        const list = refsByQuote.get(r.quote_id) ?? [];
        list.push(publicUrl(r.image_path));
        refsByQuote.set(r.quote_id, list);
      }
    }

    res.json(
      quotes.map((q) => ({
        id: q.id,
        name: q.name,
        whatsapp: q.whatsapp,
        style: q.style,
        bodyPart: q.body_part,
        size: q.size,
        description: q.description,
        references: refsByQuote.get(q.id) ?? [],
        status: q.status,
        createdAt: q.created_at,
      }))
    );
  })
);

/** Admin: muda o status (novo / respondido / fechado). */
router.patch(
  "/:id",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { id } = idParam.parse(req.params);
    const { status } = statusBody.parse(req.body);

    const [result] = await pool.query<import("mysql2").ResultSetHeader>(
      "UPDATE quotes SET status = ? WHERE id = ?",
      [status, id]
    );
    if (result.affectedRows === 0) throw new HttpError(404, "Pedido não encontrado.");

    res.json({ id, status });
  })
);

/** Admin: exclui um pedido e as imagens de referência dele. */
router.delete(
  "/:id",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { id } = idParam.parse(req.params);

    const [refs] = await pool.query<RefRow[]>(
      "SELECT quote_id, image_path FROM quote_references WHERE quote_id = ?",
      [id]
    );
    const [result] = await pool.query<import("mysql2").ResultSetHeader>(
      "DELETE FROM quotes WHERE id = ?",
      [id]
    );
    if (result.affectedRows === 0) throw new HttpError(404, "Pedido não encontrado.");

    await Promise.all(refs.map((r) => deleteImage(r.image_path)));
    res.status(204).end();
  })
);

export default router;
