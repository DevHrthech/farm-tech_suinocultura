import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: process.env.SMTP_SECURE === "true",
  auth: process.env.SMTP_USER
    ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    : undefined,
});

const FROM_ADDRESS = process.env.SMTP_FROM || "SuínoPro <no-reply@suinopro.com.br>";

export const sendPasswordResetEmail = async (to: string, resetLink: string) => {
  await transporter.sendMail({
    from: FROM_ADDRESS,
    to,
    subject: "Recuperação de senha - SuínoPro",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="color: #1e7a4c;">Recuperação de senha</h2>
        <p>Recebemos uma solicitação para redefinir a senha da sua conta SuínoPro.</p>
        <p>Clique no botão abaixo para criar uma nova senha. Este link expira em 30 minutos e só pode ser usado uma vez.</p>
        <p style="text-align: center; margin: 32px 0;">
          <a href="${resetLink}" style="background: #1c5c3d; color: #ffffff; padding: 14px 28px; border-radius: 10px; text-decoration: none; font-weight: 600;">
            Redefinir senha
          </a>
        </p>
        <p>Se você não solicitou isso, pode ignorar este e-mail com segurança — sua senha permanecerá a mesma.</p>
        <p style="color: #888; font-size: 12px;">Se o botão não funcionar, copie e cole este link no navegador: ${resetLink}</p>
      </div>
    `,
  });
};

export const sendPasswordChangedEmail = async (to: string) => {
  await transporter.sendMail({
    from: FROM_ADDRESS,
    to,
    subject: "Sua senha foi alterada - SuínoPro",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
        <h2 style="color: #1e7a4c;">Senha alterada</h2>
        <p>A senha da sua conta SuínoPro foi alterada com sucesso.</p>
        <p>Se você não fez essa alteração, contate o suporte imediatamente.</p>
      </div>
    `,
  });
};
