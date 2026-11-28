import crypto from "crypto";
import prisma from "../lib/prisma";

const TOKEN_BYTES = 32;
const TOKEN_TTL_MINUTES = 30;

const hashToken = (token: string) =>
  crypto.createHash("sha256").update(token).digest("hex");

export const PasswordResetModel = {
  createToken: async (userId: string) => {
    const token = crypto.randomBytes(TOKEN_BYTES).toString("hex");
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + TOKEN_TTL_MINUTES * 60 * 1000);

    await prisma.passwordResetToken.updateMany({
      where: { userId, usedAt: null },
      data: { usedAt: new Date() },
    });

    await prisma.passwordResetToken.create({
      data: { userId, tokenHash, expiresAt },
    });

    return token;
  },

  findValidByToken: async (token: string) => {
    const tokenHash = hashToken(token);
    return prisma.passwordResetToken.findFirst({
      where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } },
    });
  },

  markUsed: async (id: string) => {
    await prisma.passwordResetToken.update({
      where: { id },
      data: { usedAt: new Date() },
    });
  },
};
