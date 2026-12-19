/**
 * Autenticação do painel do tatuador.
 *
 * Há um único administrador, protegido por uma senha guardada como secret da Cloudflare
 * (ADMIN_PASSWORD). Ao entrar, a API devolve um JWT (HS256) válido por 7 dias.
 *
 * Por que não usar bcrypt/argon2 nem uma biblioteca de JWT?
 *  - O plano gratuito dos Workers permite só ~10 ms de CPU por requisição, e um hash de senha
 *    "caro" estouraria esse limite.
 *  - Aqui não existe tabela de usuários: a senha é um segredo de alta entropia mantido fora do
 *    código e do banco, então basta compará-la em tempo constante.
 *  - O token é montado com a WebCrypto (HMAC-SHA256), que já vem no runtime e é rápida.
 */
import { HttpError } from "./http";
import type { Env } from "./types";

const enc = new TextEncoder();
const SEVEN_DAYS = 7 * 24 * 60 * 60;

/** Base64 "URL-safe" sem padding, o formato usado em JWT. */
function toB64Url(data: ArrayBuffer | Uint8Array): string {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64Url(str: string): Uint8Array {
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Importa o JWT_SECRET como chave HMAC (só para assinar e verificar). */
function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);
}

/** Falha cedo, com mensagem clara, se os secrets não foram configurados no painel da Cloudflare. */
function assertConfigured(env: Env) {
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32 || !env.ADMIN_PASSWORD) {
    console.error("Configure JWT_SECRET (32+ caracteres) e ADMIN_PASSWORD em Settings > Variables and Secrets.");
    throw new HttpError(500, "Servidor sem configuração de acesso. Avise o responsável pelo site.");
  }
}

/**
 * Compara duas senhas em tempo constante.
 * Comparar as strings direto (===) para no primeiro caractere diferente, e esse tempo vaza
 * informação. Aqui comparamos o SHA-256 de cada uma, sempre com o mesmo tamanho (32 bytes),
 * percorrendo todos os bytes.
 */
async function safeEqual(a: string, b: string): Promise<boolean> {
  const [da, db] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const x = new Uint8Array(da);
  const y = new Uint8Array(db);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

export async function checkPassword(env: Env, password: string): Promise<boolean> {
  assertConfigured(env);
  return safeEqual(password, env.ADMIN_PASSWORD);
}

/** Gera o JWT do admin: { role: "admin", exp } assinado com HMAC-SHA256, válido por 7 dias. */
export async function signAdminToken(env: Env): Promise<string> {
  assertConfigured(env);
  const header = toB64Url(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const payload = toB64Url(
    enc.encode(JSON.stringify({ role: "admin", exp: Math.floor(Date.now() / 1000) + SEVEN_DAYS }))
  );
  const data = `${header}.${payload}`;
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(env.JWT_SECRET), enc.encode(data));
  return `${data}.${toB64Url(sig)}`;
}

/**
 * Exige o header "Authorization: Bearer <token>" de um admin logado.
 * Confere (1) o formato, (2) a assinatura, (3) o papel "admin" e (4) a validade.
 * Qualquer falha vira 401 genérico, sem dizer qual etapa falhou.
 */
export async function requireAdmin(request: Request, env: Env): Promise<void> {
  assertConfigured(env);
  const [scheme, token] = (request.headers.get("Authorization") ?? "").split(" ");
  const unauthorized = new HttpError(401, "Sessão expirada. Entre novamente.");
  if (scheme !== "Bearer" || !token) throw new HttpError(401, "Não autenticado.");

  const parts = token.split(".");
  if (parts.length !== 3) throw unauthorized;

  try {
    const valid = await crypto.subtle.verify(
      "HMAC",
      await hmacKey(env.JWT_SECRET),
      fromB64Url(parts[2]),
      enc.encode(`${parts[0]}.${parts[1]}`)
    );
    if (!valid) throw unauthorized;

    const payload = JSON.parse(new TextDecoder().decode(fromB64Url(parts[1])));
    if (payload.role !== "admin" || typeof payload.exp !== "number" || payload.exp < Date.now() / 1000) {
      throw unauthorized;
    }
  } catch {
    throw unauthorized;
  }
}
