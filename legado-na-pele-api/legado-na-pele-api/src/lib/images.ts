import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import sharp from "sharp";
import { config } from "../config";
import { HttpError } from "./errors";

export type ImageFolder = "portfolio" | "references";

/**
 * Valida que o arquivo é realmente uma imagem, corrige a rotação (EXIF),
 * remove metadados (inclusive GPS), redimensiona e salva como WebP.
 * Retorna o caminho relativo (ex.: "portfolio/uuid.webp").
 */
export async function saveImage(buffer: Buffer, folder: ImageFolder, maxSize: number): Promise<string> {
  const rel = path.posix.join(folder, `${randomUUID()}.webp`);
  const abs = path.join(config.uploadRoot, rel);

  await fs.mkdir(path.dirname(abs), { recursive: true });

  try {
    await sharp(buffer)
      .rotate()
      .resize({ width: maxSize, height: maxSize, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(abs);
  } catch {
    throw new HttpError(400, "Um dos arquivos não é uma imagem válida.");
  }

  return rel;
}

/** Apaga a imagem do disco. Nunca lança erro e nunca sai da pasta de uploads. */
export async function deleteImage(rel: string): Promise<void> {
  const abs = path.resolve(config.uploadRoot, rel);
  if (!abs.startsWith(config.uploadRoot + path.sep)) return;
  await fs.unlink(abs).catch(() => undefined);
}

export const publicUrl = (rel: string) => `${config.publicUrl}/uploads/${rel}`;
