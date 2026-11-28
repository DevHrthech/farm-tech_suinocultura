import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import prisma from "../lib/prisma";

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    tenantId: string;
    role: string;
  };
  tenantId?: string;
}

export const authMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Token não fornecido" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret") as {
      userId: string;
      tenantId: string;
      role: string;
      iat: number;
    };

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { passwordChangedAt: true, isActive: true },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ error: "Token inválido" });
    }

    const passwordChangedAtSeconds = Math.floor(user.passwordChangedAt.getTime() / 1000);
    if (decoded.iat < passwordChangedAtSeconds) {
      return res.status(401).json({ error: "Sessão expirada. Faça login novamente." });
    }

    req.user = { userId: decoded.userId, tenantId: decoded.tenantId, role: decoded.role };
    req.tenantId = decoded.tenantId;
    next();
  } catch (error) {
    return res.status(401).json({ error: "Token inválido" });
  }
};
