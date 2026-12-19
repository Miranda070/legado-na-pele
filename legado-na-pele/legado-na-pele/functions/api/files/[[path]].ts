import type { Env } from "../../_lib/types";

// Só aceita o formato exato que a API gera (pasta/uuid.extensão). Bloqueia qualquer tentativa de
// pedir outro caminho do bucket.
const KEY_RE = /^(portfolio|references)\/[0-9a-f-]{36}\.(jpg|png|webp)$/i;

/**
 * Entrega as fotos guardadas no R2.
 * O bucket não é público: todo acesso passa por aqui, o que permite definir cache e privacidade
 * diferentes para cada tipo de foto.
 */
export const onRequestGet: PagesFunction<Env> = async ({ env, params }) => {
  const raw = params.path;
  const key = Array.isArray(raw) ? raw.join("/") : String(raw ?? "");

  if (!KEY_RE.test(key)) return new Response("Não encontrado", { status: 404 });

  const object = await env.BUCKET.get(key);
  if (!object) return new Response("Não encontrado", { status: 404 });

  const headers = new Headers();
  object.writeHttpMetadata(headers); // Content-Type gravado no upload
  headers.set("ETag", object.httpEtag);

  if (key.startsWith("portfolio/")) {
    // nome único por foto: pode ficar no cache do navegador por muito tempo
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
  } else {
    // fotos de referência dos clientes: não indexar nem guardar em cache compartilhado
    headers.set("Cache-Control", "private, max-age=3600");
    headers.set("X-Robots-Tag", "noindex");
  }

  return new Response(object.body, { headers });
};
