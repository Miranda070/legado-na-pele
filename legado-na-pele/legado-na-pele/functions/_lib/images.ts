/**
 * Validação e gravação de imagens no R2.
 *
 * O navegador já redimensiona e converte a foto para JPEG antes de enviar (veja `prepareImage`
 * em src/services/api.js), porque bibliotecas como `sharp` não rodam em Workers. Mesmo assim, a
 * API não confia no cliente: qualquer requisição pode ser forjada, então o servidor confere
 * tamanho e tipo real do arquivo.
 */
import { HttpError } from "./http";
import type { Env } from "./types";

export const MAX_FILE_BYTES = 8 * 1024 * 1024;

type Detected = { ext: "jpg" | "png" | "webp"; type: string };

/** Descobre o tipo real pelo conteúdo do arquivo (não confia no nome nem no tipo informado). */
function detect(b: Uint8Array): Detected | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
    return { ext: "png", type: "image/png" };
  }
  if (
    b.length > 12 &&
    b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && // "RIFF"
    b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50 // "WEBP"
  ) {
    return { ext: "webp", type: "image/webp" };
  }
  return null;
}

export const isFile = (v: unknown): v is File => typeof v === "object" && v !== null && v instanceof File;

/**
 * Valida e grava a imagem no R2. Retorna a chave (ex.: "portfolio/uuid.jpg").
 * O nome do arquivo enviado é descartado: a chave é um UUID novo mais a extensão detectada,
 * o que evita sobrescrever arquivos, adivinhar endereços e usar nomes maliciosos.
 */
export async function saveImage(env: Env, file: File, folder: "portfolio" | "references"): Promise<string> {
  if (file.size === 0) throw new HttpError(400, "Imagem vazia.");
  if (file.size > MAX_FILE_BYTES) throw new HttpError(400, "Cada imagem pode ter até 8 MB.");

  const buffer = await file.arrayBuffer();
  const kind = detect(new Uint8Array(buffer, 0, Math.min(buffer.byteLength, 16)));
  if (!kind) throw new HttpError(400, "Envie imagens em JPG, PNG ou WebP.");

  const key = `${folder}/${crypto.randomUUID()}.${kind.ext}`;
  await env.BUCKET.put(key, buffer, { httpMetadata: { contentType: kind.type } });
  return key;
}

/** Apaga imagens do R2. Falha em silêncio (só registra): sobra de arquivo não deve derrubar a requisição. */
export async function deleteImages(env: Env, keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  try {
    await env.BUCKET.delete(keys);
  } catch (err) {
    console.error("Falha ao apagar imagens do R2", err);
  }
}

/** Endereço público (relativo) da imagem. */
export const imageUrl = (key: string) => `/api/files/${key}`;
