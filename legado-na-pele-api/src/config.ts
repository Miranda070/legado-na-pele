import "dotenv/config";
import path from "path";
import { z } from "zod";

const schema = z.object({
  PORT: z.coerce.number().int().default(3333),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),

  DB_HOST: z.string().default("localhost"),
  DB_PORT: z.coerce.number().int().default(3306),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().default(""),
  DB_NAME: z.string().min(1),

  JWT_SECRET: z.string().min(32, "JWT_SECRET precisa ter pelo menos 32 caracteres"),
  ADMIN_PASSWORD_HASH: z.string().min(20, "ADMIN_PASSWORD_HASH ausente. Rode: npm run hash-password -- \"sua-senha\""),

  CORS_ORIGINS: z.string().default("http://localhost:5173"),
  PUBLIC_URL: z.string().url().default("http://localhost:3333"),
  UPLOAD_DIR: z.string().default("uploads"),
  TRUST_PROXY: z.coerce.number().int().default(0),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error("Configuração inválida no .env:");
  for (const issue of parsed.error.issues) {
    console.error(` - ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

const env = parsed.data;

export const config = {
  port: env.PORT,
  isProd: env.NODE_ENV === "production",
  db: {
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
  },
  jwtSecret: env.JWT_SECRET,
  adminPasswordHash: env.ADMIN_PASSWORD_HASH,
  corsOrigins: env.CORS_ORIGINS.split(",").map((s) => s.trim().replace(/\/$/, "")).filter(Boolean),
  publicUrl: env.PUBLIC_URL.replace(/\/$/, ""),
  uploadRoot: path.resolve(env.UPLOAD_DIR),
  trustProxy: env.TRUST_PROXY,
};
