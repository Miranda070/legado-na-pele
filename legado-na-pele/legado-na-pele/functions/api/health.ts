import { json } from "../_lib/http";
import type { Env } from "../_lib/types";

/** Teste rápido: abra /api/health no navegador. Confere se o banco e o bucket estão ligados. */
export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const checks = {
    db: Boolean(env.DB),
    bucket: Boolean(env.BUCKET),
    jwtSecret: Boolean(env.JWT_SECRET && env.JWT_SECRET.length >= 32),
    adminPassword: Boolean(env.ADMIN_PASSWORD),
  };
  return json({ ok: Object.values(checks).every(Boolean), ...checks });
};
