import nodemailer from 'nodemailer';

const OWNER_DEFAULT_EMAIL = 'owner@example.com';
const OWNER_DEFAULT_NAME = 'CRM Owner';

function resolveSmtpConfig(settings = {}) {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT) || 465;
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE === 'true'
      : port === 465;

  const senderEmail = (
    process.env.SENDER_EMAIL ||
    settings.senderEmail ||
    OWNER_DEFAULT_EMAIL
  ).trim();

  const senderName = (
    process.env.SENDER_NAME ||
    settings.senderName ||
    OWNER_DEFAULT_NAME
  ).trim();

  const user = (process.env.SMTP_USER || senderEmail).trim();
  const rawPass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');
  const isPlaceholder =
    !rawPass || rawPass === 'your_gmail_app_password_here';

  return {
    host,
    port,
    secure,
    user,
    pass: isPlaceholder ? '' : rawPass,
    senderEmail,
    senderName,
    configured: Boolean(user && !isPlaceholder),
  };
}

export function getEmailStatus(settings = {}) {
  const cfg = resolveSmtpConfig(settings);
  return {
    configured: cfg.configured,
    host: cfg.host,
    port: cfg.port,
    senderEmail: cfg.senderEmail,
    senderName: cfg.senderName,
  };
}

export async function sendRealEmail({ to, toName = '', subject, body, sender = {} }) {
  const cfg = resolveSmtpConfig(sender);

  if (!cfg.configured) {
    const err = new Error(
      `SMTP password is not configured yet. Add your Gmail App Password to SMTP_PASS in server/.env for ${cfg.senderEmail} and restart or save.`
    );
    err.status = 400;
    throw err;
  }

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
  });

  const fromHeader = cfg.senderName
    ? `"${cfg.senderName}" <${cfg.senderEmail}>`
    : cfg.senderEmail;

  const toHeader = toName ? `"${toName}" <${to}>` : to;

  const info = await transporter.sendMail({
    from: fromHeader,
    replyTo: cfg.senderEmail,
    to: toHeader,
    subject,
    text: body,
  });

  return {
    messageId: info.messageId,
    accepted: info.accepted,
    rejected: info.rejected,
    from: cfg.senderEmail,
    to,
  };
}
