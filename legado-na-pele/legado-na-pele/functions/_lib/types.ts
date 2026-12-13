export interface Env {
  /** Banco D1 (binding "DB") */
  DB: D1Database;
  /** Bucket R2 das fotos (binding "BUCKET") */
  BUCKET: R2Bucket;
  /** Segredo para assinar o login. Mínimo 32 caracteres. */
  JWT_SECRET: string;
  /** Senha do painel do tatuador. */
  ADMIN_PASSWORD: string;
}

export const CATEGORIES = ["lettering", "realismo", "boldline", "cicatrizadas"] as const;
export const QUOTE_STATUS = ["novo", "respondido", "fechado"] as const;

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
