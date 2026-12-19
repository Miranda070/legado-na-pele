import { requireAdmin } from "../../_lib/auth";
import { HttpError, json, noContent, readJson } from "../../_lib/http";
import { deleteImages } from "../../_lib/images";
import { QUOTE_STATUS, UUID_RE, type Env } from "../../_lib/types";

/** O id vem da URL: só aceita UUID, antes de chegar perto do banco. */
function idFrom(params: Record<string, string | string[]>): string {
  const id = String(params.id ?? "");
  if (!UUID_RE.test(id)) throw new HttpError(400, "Identificador inválido.");
  return id;
}

/** Admin: muda o status (novo / respondido / fechado). */
export const onRequestPatch: PagesFunction<Env> = async ({ request, env, params }) => {
  await requireAdmin(request, env);
  const id = idFrom(params);

  const body = await readJson<{ status?: unknown }>(request);
  const status = typeof body.status === "string" ? body.status : "";
  if (!(QUOTE_STATUS as readonly string[]).includes(status)) throw new HttpError(400, "Status inválido.");

  const result = await env.DB.prepare("UPDATE quotes SET status = ?1 WHERE id = ?2").bind(status, id).run();
  if (result.meta.changes === 0) throw new HttpError(404, "Pedido não encontrado.");

  return json({ id, status });
};

/** Admin: exclui o pedido e as fotos de referência dele. */
export const onRequestDelete: PagesFunction<Env> = async ({ request, env, params }) => {
  await requireAdmin(request, env);
  const id = idFrom(params);

  const { results: refs } = await env.DB.prepare("SELECT image_key FROM quote_references WHERE quote_id = ?1")
    .bind(id)
    .all<{ image_key: string }>();

  const [, deleted] = await env.DB.batch([
    env.DB.prepare("DELETE FROM quote_references WHERE quote_id = ?1").bind(id),
    env.DB.prepare("DELETE FROM quotes WHERE id = ?1").bind(id),
  ]);
  if (deleted.meta.changes === 0) throw new HttpError(404, "Pedido não encontrado.");

  await deleteImages(env, refs.map((r) => r.image_key));
  return noContent();
};
