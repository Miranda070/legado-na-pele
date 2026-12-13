import { requireAdmin } from "../../_lib/auth";
import { HttpError, json, readForm, text } from "../../_lib/http";
import { deleteImages, imageUrl, isFile, saveImage } from "../../_lib/images";
import { CATEGORIES, type Env } from "../../_lib/types";

interface Row {
  id: string;
  title: string;
  category: string;
  image_key: string;
  created_at: string;
}

/** Público: lista o portfólio, do mais novo para o mais antigo. */
export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const category = new URL(request.url).searchParams.get("category");
  if (category && !(CATEGORIES as readonly string[]).includes(category)) {
    throw new HttpError(400, "Categoria inválida.");
  }

  const base = "SELECT id, title, category, image_key, created_at FROM portfolio_items";
  const stmt = category
    ? env.DB.prepare(`${base} WHERE category = ?1 ORDER BY created_at DESC`).bind(category)
    : env.DB.prepare(`${base} ORDER BY created_at DESC`);

  const { results } = await stmt.all<Row>();

  return json(
    results.map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category,
      imageUrl: imageUrl(r.image_key),
      createdAt: r.created_at,
    }))
  );
};

/** Admin: adiciona uma foto ao portfólio. */
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  await requireAdmin(request, env);

  const form = await readForm(request);
  const file = form.get("image");
  if (!isFile(file)) throw new HttpError(400, "Envie uma imagem.");

  const category = text(form, "category", { min: 1, max: 20, message: "Categoria inválida." });
  if (!(CATEGORIES as readonly string[]).includes(category)) throw new HttpError(400, "Categoria inválida.");

  const title = text(form, "title", { max: 120, message: "O título pode ter até 120 caracteres." }) || "Tatuagem";

  const key = await saveImage(env, file, "portfolio");
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  try {
    await env.DB.prepare(
      "INSERT INTO portfolio_items (id, title, category, image_key, created_at) VALUES (?1, ?2, ?3, ?4, ?5)"
    )
      .bind(id, title, category, key, createdAt)
      .run();
  } catch (err) {
    await deleteImages(env, [key]);
    throw err;
  }

  return json({ id, title, category, imageUrl: imageUrl(key), createdAt }, 201);
};
