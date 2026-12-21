import nodemailer from "nodemailer";

// SMTP settings come from server/.env:
//   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM
// With Gmail: SMTP_HOST=smtp.gmail.com, SMTP_PORT=465, SMTP_USER=you@gmail.com,
// SMTP_PASS=<16-character app password>, not your normal Gmail password.
//
// Hosts that block email ports (e.g. Render's free plan) can use Brevo's web API instead:
//   BREVO_API_KEY=<key from Brevo → SMTP & API → API keys>, MAIL_FROM=Orbito <sender@...>
// The sender address must be verified in Brevo (Senders, domains & dedicated IPs).
// When BREVO_API_KEY is set it is used; otherwise SMTP is used.

let transporter = null;

const BREVO_URL = "https://api.brevo.com/v3/smtp/email";

function useBrevo() {
  return Boolean(process.env.BREVO_API_KEY);
}

export function isMailConfigured() {
  if (useBrevo()) return Boolean(process.env.MAIL_FROM);
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

// "Orbito <orbito6767@gmail.com>" → { name: "Orbito", email: "orbito6767@gmail.com" }
function parseFrom(from) {
  const m = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(from || "");
  return m ? { name: m[1] || undefined, email: m[2] } : { email: String(from).trim() };
}

async function sendWithBrevo(to, subject, { html, text }) {
  const res = await fetch(BREVO_URL, {
    method: "POST",
    headers: {
      "api-key": process.env.BREVO_API_KEY,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: parseFrom(process.env.MAIL_FROM),
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Brevo send failed (${res.status}): ${detail.slice(0, 200)}`);
  }
}

function getTransporter() {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT) || 587;
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465, // 465 = TLS from the start; 587 upgrades with STARTTLS
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function layout({ name, intro, buttonText, link, outro }) {
  const safeName = escapeHtml(name || "there");
  const html = `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1d2433">
    <h2 style="margin:0 0 16px;color:#2e5e8e">Orbito</h2>
    <p>Hi ${safeName},</p>
    <p>${intro}</p>
    <p style="margin:24px 0">
      <a href="${link}" style="background:#2e5e8e;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block">${buttonText}</a>
    </p>
    <p style="font-size:13px;color:#5b6475">Or paste this link into your browser:<br><span style="word-break:break-all">${link}</span></p>
    <p style="font-size:13px;color:#5b6475">${outro}</p>
  </div>`;
  const text = `Hi ${name || "there"},\n\n${intro}\n\n${buttonText}: ${link}\n\n${outro}\n`;
  return { html, text };
}

async function send(to, subject, body) {
  if (useBrevo()) return sendWithBrevo(to, subject, body);
  await getTransporter().sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    ...body,
  });
}

export function sendVerificationEmail(user, link) {
  return send(
    user.email,
    "Confirm your email for Orbito",
    layout({
      name: user.name,
      intro: "Thanks for signing up. Confirm your email address to start using your account.",
      buttonText: "Verify email",
      link,
      outro: "This link works for 24 hours. If you didn't create an account, you can ignore this email.",
    })
  );
}

export function sendPasswordResetEmail(user, link) {
  return send(
    user.email,
    "Reset your Orbito password",
    layout({
      name: user.name,
      intro: "We got a request to reset your password. Choose a new one with the button below.",
      buttonText: "Reset password",
      link,
      outro: "This link works for 1 hour. If you didn't ask for this, ignore this email and your password stays the same.",
    })
  );
}
