import { HttpError } from "./http";

/**
 * Limite simples de tentativas guardado no D1.
 * Lança erro 429 quando a chave passa de `limit` tentativas dentro da janela.
 */
export async function rateLimit(
  db: D1Database,
  key: string,
  limit: number,
  windowSeconds: number,
  message: string
): Promise<void> {
  const now = Math.floor(Date.now() / 1000);

  await db.prepare("DELETE FROM rate_limits WHERE reset_at < ?1").bind(now).run();

  const row = await db
    .prepare(
      `INSERT INTO rate_limits (key, count, reset_at) VALUES (?1, 1, ?2)
       ON CONFLICT(key) DO UPDATE SET count = count + 1
       RETURNING count`
    )
    .bind(key, now + windowSeconds)
    .first<{ count: number }>();

  if (row && row.count > limit) throw new HttpError(429, message);
}
