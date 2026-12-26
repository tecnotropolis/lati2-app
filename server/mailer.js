/**
 * ============================================================================
 * LATI2 — PROPIEDAD INTELECTUAL Y TITULARIDAD EXCLUSIVA
 * ----------------------------------------------------------------------------
 * Toda esta idea, código fuente, diseño, derechos de propiedad intelectual,
 * derechos de autor y el 100% de sus ganancias e ingresos pertenecen de forma
 * exclusiva a:
 *   Marlon Julio Pérez Gómez — C.I. V-17.440.055 — Venezolano.
 * Copyright (c) 2026 Marlon Julio Pérez Gómez. Todos los derechos reservados.
 * ============================================================================
 */
const nodemailer = require('nodemailer');
const config = require('./config');
const { db, getAllSettings } = require('./db');

function wrapEmailHtml({ brandName, title, preheader, bodyHtml }) {
  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <title>${title}</title>
</head>
<body style="margin:0;padding:24px;background:#FAF5F2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1A1416;">
  <div style="display:none;max-height:0;overflow:hidden;">${preheader || title}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border-radius:18px;border:1px solid #EFE4DF;overflow:hidden;">
    <tr>
      <td style="padding:28px 32px;background:linear-gradient(135deg,#8C102B,#B3193B);color:#FFF8F5;text-align:center;">
        <div style="font-size:28px;line-height:1;">❤️</div>
        <div style="font-family:Georgia,serif;font-size:24px;letter-spacing:0.06em;margin-top:8px;">${brandName}</div>
        <div style="font-size:12px;opacity:0.85;letter-spacing:0.12em;text-transform:uppercase;margin-top:4px;">Top Latidos · Sin fronteras</div>
      </td>
    </tr>
    <tr>
      <td style="padding:32px;font-size:15px;line-height:1.6;color:#2C2225;">
        ${bodyHtml}
      </td>
    </tr>
    <tr>
      <td style="padding:18px 32px;background:#FDF8F6;border-top:1px solid #EFE4DF;font-size:12px;color:#7A6B70;text-align:center;">
        Este mensaje fue enviado automáticamente desde el seudo-correo oficial de notificaciones de ${brandName}. Por favor no respondas a esta dirección.
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendPseudoEmail({ to, subject, bodyHtml, textBody, preheader, sensitive = false }) {
  const settings = getAllSettings();
  const brandName = settings.brandName || config.BRAND.name;
  const fromName = settings.mailFromName || config.MAIL.fromName;
  const fromAddress = settings.mailFromAddress || config.MAIL.fromAddress;
  const fromFormatted = `${fromName} <${fromAddress}>`;

  const html = wrapEmailHtml({ brandName, title: subject, preheader, bodyHtml });
  const text = textBody || subject;

  let provider = 'pseudo-sandbox';
  let status = 'unconfigured-no-delivery';
  let delivered = false;
  let actualFrom = fromFormatted;
  let deliveryError = '';

  // Option 1: Resend HTTP API (recommended for custom domains)
  if (config.MAIL.resendApiKey) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.MAIL.resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromFormatted,
          to: [to],
          subject,
          html,
          text,
          reply_to: config.MAIL.replyTo,
        }),
      });
      if (res.ok) {
        provider = 'resend';
        status = 'sent';
        delivered = true;
      } else {
        provider = 'resend-error';
        status = 'failed';
        deliveryError = `HTTP ${res.status}`;
      }
    } catch (err) {
      provider = 'resend-error';
      status = 'failed';
      deliveryError = err.message || 'network-error';
    }
  } else if (config.MAIL.brevoApiKey) {
    // Option 2: Brevo Transactional HTTP API (free 300/day, works over HTTPS 443)
    try {
      const senderEmail = process.env.BREVO_SENDER_EMAIL || fromAddress;
      actualFrom = `${fromName} <${senderEmail}>`;
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': config.MAIL.brevoApiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          sender: { name: fromName, email: senderEmail },
          to: [{ email: to }],
          replyTo: { email: config.MAIL.replyTo || senderEmail, name: fromName },
          subject,
          htmlContent: html,
          textContent: text,
        }),
      });
      if (res.ok) {
        provider = 'brevo';
        status = 'sent';
        delivered = true;
      } else {
        provider = 'brevo-error';
        status = 'failed';
        deliveryError = `HTTP ${res.status}`;
      }
    } catch (err) {
      provider = 'brevo-error';
      status = 'failed';
      deliveryError = err.message || 'network-error';
    }
  } else if (config.MAIL.smtpHost && config.MAIL.smtpUser && config.MAIL.smtpPass) {
    // Option 3: Standard SMTP (Gmail App Password, Brevo SMTP, Zoho, Postmark, etc.)
    try {
      const isGmail = String(config.MAIL.smtpHost).toLowerCase().includes('gmail.com');
      const smtpFromAddress = isGmail ? config.MAIL.smtpUser : fromAddress;
      actualFrom = `${fromName} <${smtpFromAddress}>`;
      const transporter = nodemailer.createTransport({
        host: config.MAIL.smtpHost,
        port: config.MAIL.smtpPort,
        secure: config.MAIL.smtpPort === 465,
        auth: {
          user: config.MAIL.smtpUser,
          pass: config.MAIL.smtpPass,
        },
      });
      await transporter.sendMail({
        from: actualFrom,
        to,
        replyTo: config.MAIL.replyTo || smtpFromAddress,
        subject,
        html,
        text,
      });
      provider = 'smtp';
      status = 'sent';
      delivered = true;
    } catch (err) {
      provider = 'smtp-error';
      status = 'failed';
      deliveryError = err.message || 'smtp-error';
    }
  }

  // NEVER store plaintext OTP / password-recovery codes in emails_log!
  const loggedHtml = sensitive
    ? '<p>Código confidencial enviado exclusivamente por correo electrónico (oculto por seguridad).</p>'
    : html;
  const loggedText = sensitive
    ? 'Código confidencial enviado exclusivamente por correo electrónico (oculto por seguridad).'
    : text;

  db.prepare(`
    INSERT INTO emails_log (from_address, to_address, subject, html_body, text_body, provider, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(actualFrom, to, subject, loggedHtml, loggedText, provider, status);

  return { from: actualFrom, to, subject, provider, status, delivered, deliveryError };
}

function isRealEmailConfigured() {
  return Boolean(
    config.MAIL.resendApiKey ||
      config.MAIL.brevoApiKey ||
      (config.MAIL.smtpHost && config.MAIL.smtpUser && config.MAIL.smtpPass)
  );
}

module.exports = { sendPseudoEmail, isRealEmailConfigured };

