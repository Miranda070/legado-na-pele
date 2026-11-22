import { Router } from "express";
import { randomUUID } from "crypto";
import type { RowDataPacket } from "mysql2";
import { z } from "zod";
import { pool } from "../db";
import { CATEGORIES } from "../lib/constants";
import { HttpError } from "../lib/errors";
import { deleteImage, publicUrl, saveImage } from "../lib/images";
import { requireAdmin } from "../middleware/auth";
import { asyncHandler } from "../middleware/error";
import { uploadSingleImage } from "../middleware/upload";

const router = Router();

interface PortfolioRow extends RowDataPacket {
  id: string;
  title: string;
  category: string;
  image_path: string;
  created_at: Date;
}

const listQuery = z.object({
  category: z.enum(CATEGORIES).optional(),
});

const createSchema = z.object({
  title: z
    .string()
    .trim()
    .max(120, "O título pode ter até 120 caracteres.")
    .optional()
    .transform((v) => v || "Tatuagem"),
  category: z.enum(CATEGORIES, { errorMap: () => ({ message: "Categoria inválida." }) }),
});

const idParam = z.object({ id: z.string().uuid("Identificador inválido.") });

/** Público: lista o portfólio (mais novos primeiro). */
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { category } = listQuery.parse(req.query);

    const [rows] = category
      ? await pool.query<PortfolioRow[]>(
          "SELECT id, title, category, image_path, created_at FROM portfolio_items WHERE category = ? ORDER BY created_at DESC",
          [category]
        )
      : await pool.query<PortfolioRow[]>(
          "SELECT id, title, category, image_path, created_at FROM portfolio_items ORDER BY created_at DESC"
        );

    res.json(
      rows.map((r) => ({
        id: r.id,
        title: r.title,
        category: r.category,
        imageUrl: publicUrl(r.image_path),
        createdAt: r.created_at,
      }))
    );
  })
);

/** Admin: adiciona uma imagem ao portfólio. */
router.post(
  "/",
  requireAdmin,
  uploadSingleImage,
  asyncHandler(async (req, res) => {
    if (!req.file) throw new HttpError(400, "Envie uma imagem.");
    const { title, category } = createSchema.parse(req.body);

    const imagePath = await saveImage(req.file.buffer, "portfolio", 1600);
    const id = randomUUID();
    const createdAt = new Date();

    try {
      await pool.query(
        "INSERT INTO portfolio_items (id, title, category, image_path, created_at) VALUES (?, ?, ?, ?, ?)",
        [id, title, category, imagePath, createdAt]
      );
    } catch (err) {
      await deleteImage(imagePath);
      throw err;
    }

    res.status(201).json({ id, title, category, imageUrl: publicUrl(imagePath), createdAt });
  })
);

/** Admin: remove uma imagem do portfólio (banco + disco). */
router.delete(
  "/:id",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { id } = idParam.parse(req.params);

    const [rows] = await pool.query<PortfolioRow[]>(
      "SELECT image_path FROM portfolio_items WHERE id = ?",
      [id]
    );
    if (rows.length === 0) throw new HttpError(404, "Imagem não encontrada.");

    await pool.query("DELETE FROM portfolio_items WHERE id = ?", [id]);
    await deleteImage(rows[0].image_path);

    res.status(204).end();
  })
);

export default router;
