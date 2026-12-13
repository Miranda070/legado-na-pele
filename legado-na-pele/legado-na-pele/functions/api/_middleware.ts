import { errorResponse } from "../_lib/http";
import type { Env } from "../_lib/types";

/** Pega qualquer erro das rotas /api e devolve JSON; também aplica cabeçalhos de segurança. */
export const onRequest: PagesFunction<Env> = async (context) => {
  let response: Response;
  try {
    response = await context.next();
  } catch (err) {
    response = errorResponse(err);
  }

  const out = new Response(response.body, response);
  out.headers.set("X-Content-Type-Options", "nosniff");
  if (!out.headers.has("Cache-Control")) out.headers.set("Cache-Control", "no-store");
  return out;
};
