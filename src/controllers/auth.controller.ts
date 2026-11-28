import { Response } from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { UserModel } from "../models/user.model";
import { PasswordResetModel } from "../models/password-reset.model";
import { sendPasswordResetEmail, sendPasswordChangedEmail } from "../lib/mailer";
import { AuthRequest } from "../middleware/auth.middleware";

export const AuthController = {
  login: async (req: AuthRequest, res: Response) => {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ error: "Email e senha são obrigatórios" });
    }

    const user = await UserModel.findByEmail(email);

    if (!user) {
      return res.status(401).json({ error: "Credenciais inválidas" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
      return res.status(401).json({ error: "Credenciais inválidas" });
    }

    const token = jwt.sign(
      {
        userId: user.id,
        tenantId: user.tenantId,
        role: user.role,
      },
      process.env.JWT_SECRET || "secret",
      { expiresIn: "24h" }
    );

    res.json({
      token,
      user: {
        id: user.id,
        nomeCompleto: user.nomeCompleto,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
    });
  },

  register: async (req: AuthRequest, res: Response) => {
    try {
      const { nomeCompleto, email, password } = req.body;

      if (!email || !password || !nomeCompleto) {
        return res
          .status(400)
          .json({ error: "Nome completo, email e senha são obrigatórios" });
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: "Email inválido" });
      }

      if (password.length < 6) {
        return res.status(400).json({ error: "Senha deve ter pelo menos 6 caracteres" });
      }

      const existingUser = await UserModel.findByEmail(email);
      if (existingUser) {
        return res.status(409).json({ error: "Email já está em uso" });
      }

      const passwordHash = await bcrypt.hash(password, 10);

      console.log(`[AUTH DEBUG] Criando novo usuário: email=${email}, nomeCompleto=${nomeCompleto}`);
      const user = await UserModel.upsertByEmail(email, {
        nomeCompleto,
        role: "aluno",
        tenantId: "tenant-1",
        passwordHash,
      });
      console.log(`[AUTH DEBUG] Usuário criado com sucesso: id=${user.id}, email=${user.email}`);

      const token = jwt.sign(
        {
          userId: user.id,
          tenantId: user.tenantId,
          role: user.role,
        },
        process.env.JWT_SECRET || "secret",
        { expiresIn: "24h" }
      );

      res.status(201).json({
        token,
        user: {
          id: user.id,
          nomeCompleto: user.nomeCompleto,
          email: user.email,
          role: user.role,
          avatarUrl: user.avatarUrl,
        },
      });
    } catch (error) {
      console.error("[AUTH ERROR] Erro no registro:", error);
      console.error("[AUTH ERROR] Stack trace:", (error as Error).stack);
      res.status(500).json({ error: "Erro ao criar conta. Tente novamente." });
    }
  },

  forgotPassword: async (req: AuthRequest, res: Response) => {
    const { email } = req.body;
    const genericMessage = {
      message: "Se o e-mail estiver cadastrado, você receberá as instruções.",
    };

    if (!email) {
      return res.status(400).json({ error: "Email é obrigatório" });
    }

    try {
      const user = await UserModel.findByEmail(email);

      if (user && user.isActive) {
        const token = await PasswordResetModel.createToken(user.id);
        const appUrl = process.env.APP_URL || "http://localhost:4200";
        const resetLink = `${appUrl}/reset-password?token=${token}`;

        sendPasswordResetEmail(user.email, resetLink).catch((error) => {
          console.error("[AUTH ERROR] Falha ao enviar e-mail de recuperação:", error);
        });
      }

      return res.json(genericMessage);
    } catch (error) {
      console.error("[AUTH ERROR] Erro em forgotPassword:", error);
      return res.json(genericMessage);
    }
  },

  resetPassword: async (req: AuthRequest, res: Response) => {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({ error: "Token e nova senha são obrigatórios" });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: "Senha deve ter pelo menos 8 caracteres" });
    }

    try {
      const record = await PasswordResetModel.findValidByToken(token);

      if (!record) {
        return res.status(400).json({ error: "Link inválido ou expirado. Solicite um novo." });
      }

      await UserModel.setPassword(record.userId, password);
      await PasswordResetModel.markUsed(record.id);

      const user = await UserModel.findById(record.userId);
      if (user) {
        sendPasswordChangedEmail(user.email).catch((error) => {
          console.error("[AUTH ERROR] Falha ao enviar e-mail de confirmação:", error);
        });
      }

      return res.json({ message: "Senha alterada com sucesso." });
    } catch (error) {
      console.error("[AUTH ERROR] Erro em resetPassword:", error);
      return res.status(500).json({ error: "Erro ao redefinir senha. Tente novamente." });
    }
  },
};
