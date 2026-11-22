import type { NextFunction, Request, RequestHandler, Response } from "express";
import multer from "multer";
import { ZodError } from "zod";
import { HttpError } from "../lib/errors";

/** Express 4 não captura erros de funções async sozinho. */
export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };

export function notFound(_req: Request, res: Response) {
  res.status(404).json({ message: "Rota não encontrada." });
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message });
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      message: err.issues[0]?.message ?? "Dados inválidos.",
      issues: err.issues.map((i) => ({ field: i.path.join("."), message: i.message })),
    });
  }

  if (err instanceof multer.MulterError) {
    const messages: Record<string, string> = {
      LIMIT_FILE_SIZE: "Cada imagem pode ter até 8 MB.",
      LIMIT_FILE_COUNT: "Quantidade de imagens acima do limite.",
      LIMIT_UNEXPECTED_FILE: "Campo de arquivo inesperado.",
    };
    return res.status(400).json({ message: messages[err.code] ?? "Erro no envio do arquivo." });
  }

  // JSON malformado no corpo
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({ message: "Corpo da requisição inválido." });
  }

  console.error(err);
  return res.status(500).json({ message: "Erro interno do servidor." });
}
