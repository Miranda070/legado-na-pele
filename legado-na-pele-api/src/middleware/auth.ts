import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config";
import { HttpError } from "../lib/errors";

export function signAdminToken(): string {
  return jwt.sign({ role: "admin" }, config.jwtSecret, { expiresIn: "7d" });
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return next(new HttpError(401, "Não autenticado."));
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    if (typeof payload === "object" && payload.role === "admin") return next();
  } catch {
    /* token inválido ou expirado */
  }
  return next(new HttpError(401, "Sessão expirada. Entre novamente."));
}
