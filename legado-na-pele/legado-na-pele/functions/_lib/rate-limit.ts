import { HttpError } from "./http";

/**
 * Limite simples de tentativas guardado no D1 (janela fixa).
 * Lança erro 429 quando a chave passa de `limit` tentativas dentro da janela.
 *
 * `key` identifica quem está sendo limitado e para quê, por exemplo "login:<ip>" ou "quote:<ip>".
 *
 * Decisões:
 *  - O Worker não guarda memória entre requisições, então o contador precisa ficar num
 *    armazenamento externo. O D1 já está no projeto, então não precisa de serviço extra.
 *  - O INSERT ... ON CONFLICT ... RETURNING incrementa e lê o contador numa única instrução,
 *    sem a corrida de "ler, somar, gravar" entre requisições simultâneas.
 *  - Toda tentativa conta, inclusive as que dão certo. Isso é simples e suficiente para frear
 *    tentativa de adivinhar a senha e envio em massa do formulário.
 */
export async function rateLimit(
  db: D1Database,
  key: string,
  limit: number,
  windowSeconds: number,
  message: string
): Promise<void> {
  const now = Math.floor(Date.now() / 1000);

  // limpeza: apaga janelas vencidas (mantém a tabela pequena e reinicia a contagem de quem já esperou)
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
