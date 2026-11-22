import { Router } from "express";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { config } from "../config";
import { HttpError } from "../lib/errors";
import { signAdminToken } from "../middleware/auth";
import { asyncHandler } from "../middleware/error";

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Muitas tentativas. Aguarde alguns minutos." },
});

const loginSchema = z.object({
  password: z.string().min(1, "Informe a senha.").max(200),
});

router.post(
  "/login",
  loginLimiter,
  asyncHandler(async (req, res) => {
    const { password } = loginSchema.parse(req.body);
    const ok = await bcrypt.compare(password, config.adminPasswordHash);
    if (!ok) throw new HttpError(401, "Senha incorreta.");
    res.json({ token: signAdminToken() });
  })
);

export default router;
