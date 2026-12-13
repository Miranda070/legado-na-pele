import { requireAdmin } from "../../_lib/auth";
import { HttpError, noContent } from "../../_lib/http";
import { deleteImages } from "../../_lib/images";
import { UUID_RE, type Env } from "../../_lib/types";

/** Admin: remove a foto do portfólio (banco e arquivo). */
export const onRequestDelete: PagesFunction<Env> = async ({ request, env, params }) => {
  await requireAdmin(request, env);

  const id = String(params.id ?? "");
  if (!UUID_RE.test(id)) throw new HttpError(400, "Identificador inválido.");

  const row = await env.DB.prepare("SELECT image_key FROM portfolio_items WHERE id = ?1")
    .bind(id)
    .first<{ image_key: string }>();
  if (!row) throw new HttpError(404, "Imagem não encontrada.");

  await env.DB.prepare("DELETE FROM portfolio_items WHERE id = ?1").bind(id).run();
  await deleteImages(env, [row.image_key]);

  return noContent();
};
