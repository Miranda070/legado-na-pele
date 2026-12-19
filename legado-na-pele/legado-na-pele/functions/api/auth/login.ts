import { checkPassword, signAdminToken } from "../../_lib/auth";
import { HttpError, clientIp, json, readJson } from "../../_lib/http";
import { rateLimit } from "../../_lib/rate-limit";
import type { Env } from "../../_lib/types";

/** Público: troca a senha do admin por um token. Limitado a 10 tentativas por IP a cada 15 minutos. */
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  await rateLimit(
    env.DB,
    `login:${clientIp(request)}`,
    10,
    15 * 60,
    "Muitas tentativas. Aguarde alguns minutos."
  );

  const body = await readJson<{ password?: unknown }>(request);
  const password = typeof body.password === "string" ? body.password : "";
  if (!password || password.length > 200) throw new HttpError(400, "Informe a senha.");

  if (!(await checkPassword(env, password))) throw new HttpError(401, "Senha incorreta.");

  return json({ token: await signAdminToken(env) });
};
