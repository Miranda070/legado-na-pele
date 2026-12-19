import { requireAdmin } from "../../_lib/auth";
import { HttpError, clientIp, json, readForm, text } from "../../_lib/http";
import { deleteImages, imageUrl, isFile, saveImage } from "../../_lib/images";
import { rateLimit } from "../../_lib/rate-limit";
import type { Env } from "../../_lib/types";

const MAX_REFERENCES = 3;

interface QuoteRow {
  id: string;
  name: string;
  whatsapp: string;
  style: string;
  body_part: string;
  size: string;
  description: string;
  status: string;
  created_at: string;
}

/**
 * Público: recebe um pedido de orçamento (multipart, com até 3 fotos de referência).
 *
 * Ordem das etapas, de propósito: limite por IP, validação de todos os campos, e só então
 * gravação. Assim nada é salvo se algum dado estiver inválido.
 */
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  await rateLimit(
    env.DB,
    `quote:${clientIp(request)}`,
    5,
    60 * 60,
    "Você já enviou vários pedidos. Tente novamente mais tarde ou chame no WhatsApp."
  );

  const form = await readForm(request);

  const name = text(form, "name", { min: 2, max: 100, message: "Informe seu nome." });
  const whatsapp = text(form, "whatsapp", { max: 30, message: "WhatsApp inválido." });
  const digits = whatsapp.replace(/\D/g, "").length;
  if (digits < 10 || digits > 13) throw new HttpError(400, "Informe um WhatsApp válido com DDD.");

  const style = text(form, "style", { min: 1, max: 40, message: "Escolha um estilo." });
  const bodyPart = text(form, "bodyPart", { min: 1, max: 40, message: "Escolha o local do corpo." });
  const size = text(form, "size", { min: 1, max: 60, message: "Escolha um tamanho." });
  const description = text(form, "description", {
    min: 10,
    max: 2000,
    message: "Conte um pouco mais sobre a ideia (de 10 a 2000 caracteres).",
  });

  const files = form.getAll("references").filter(isFile);
  if (files.length > MAX_REFERENCES) throw new HttpError(400, `Envie no máximo ${MAX_REFERENCES} referências.`);

  // As fotos vão para o R2 antes do banco. Se algo falhar depois, o catch apaga as que já subiram,
  // para não deixar arquivos órfãos no bucket.
  const keys: string[] = [];
  try {
    for (const file of files) keys.push(await saveImage(env, file, "references"));

    const id = crypto.randomUUID();
    const insertQuote = env.DB.prepare(
      `INSERT INTO quotes (id, name, whatsapp, style, body_part, size, description, status, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'novo', ?8)`
    ).bind(id, name, whatsapp, style, bodyPart, size, description, new Date().toISOString());

    const insertRefs = keys.map((key) =>
      env.DB.prepare("INSERT INTO quote_references (quote_id, image_key) VALUES (?1, ?2)").bind(id, key)
    );

    // batch() roda tudo ou nada: não existe pedido sem as referências, nem referência sem pedido
    await env.DB.batch([insertQuote, ...insertRefs]);

    return json({ id }, 201);
  } catch (err) {
    await deleteImages(env, keys);
    throw err;
  }
};

/** Admin: lista todos os pedidos, do mais novo para o mais antigo. */
export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  await requireAdmin(request, env);

  const { results: quotes } = await env.DB.prepare(
    `SELECT id, name, whatsapp, style, body_part, size, description, status, created_at
     FROM quotes ORDER BY created_at DESC`
  ).all<QuoteRow>();

  const { results: refs } = await env.DB.prepare(
    "SELECT quote_id, image_key FROM quote_references ORDER BY id"
  ).all<{ quote_id: string; image_key: string }>();

  const byQuote = new Map<string, string[]>();
  for (const r of refs) {
    const list = byQuote.get(r.quote_id) ?? [];
    list.push(imageUrl(r.image_key));
    byQuote.set(r.quote_id, list);
  }

  return json(
    quotes.map((q) => ({
      id: q.id,
      name: q.name,
      whatsapp: q.whatsapp,
      style: q.style,
      bodyPart: q.body_part,
      size: q.size,
      description: q.description,
      references: byQuote.get(q.id) ?? [],
      status: q.status,
      createdAt: q.created_at,
    }))
  );
};
