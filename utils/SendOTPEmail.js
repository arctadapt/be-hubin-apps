const nodemailer = require('nodemailer');

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

function buildResetEmail(to, otp, resetUrl) {
  const url = new URL(resetUrl);
  if (!['https:', 'http:'].includes(url.protocol)) throw new Error('Invalid reset URL');
  const safeUrl = escapeHtml(url.href);
  const safeOtp = escapeHtml(otp);
  return {
    to,
    subject: 'Hubin Apps — Kode reset password',
    text: 'Kode OTP Hubin Apps: ' + otp + '\nReset password: ' + url.href +
      '\nKode berlaku selama 1 jam. Abaikan jika Anda tidak meminta reset password.',
    html: '<h2>Reset password Hubin Apps</h2>' +
      '<p>Gunakan kode OTP berikut:</p><p style="font-size:28px;font-weight:bold;letter-spacing:4px">' +
      safeOtp + '</p><p><a href="' + safeUrl + '">Reset password</a></p>' +
      '<p>Kode berlaku selama 1 jam. Jika Anda tidak meminta reset password, abaikan email ini.</p>',
  };
}

async function sendViaResend(message, env, request) {
  if (!env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL) {
    throw new Error('Resend email configuration is incomplete');
  }

  // Do not log request bodies, provider responses or credentials.
  let response;
  try {
    response = await request('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + env.RESEND_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ...message, from: env.RESEND_FROM_EMAIL, to: [message.to] }),
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new Error('Email provider could not be reached');
  }
  if (!response.ok) throw new Error('Email provider rejected the request (HTTP ' + response.status + ')');
}

async function sendResetPasswordEmail(toEmail, otp, resetUrl, options = {}) {
  const env = options.env || process.env;
  const mailer = env.MAIL_MAILER || (env.RESEND_API_KEY ? 'resend' : 'smtp');
  const message = buildResetEmail(toEmail, otp, resetUrl);

  if (mailer === 'resend') {
    return sendViaResend(message, env, options.fetch || globalThis.fetch);
  }
  if (mailer !== 'smtp') throw new Error('Unsupported email provider');
  if (!env.MAIL_HOST || !env.MAIL_FROM_ADDRESS) throw new Error('SMTP configuration is incomplete');

  const transporter = nodemailer.createTransport({
    host: env.MAIL_HOST,
    port: Number(env.MAIL_PORT) || 587,
    secure: env.MAIL_ENCRYPTION === 'ssl',
    requireTLS: env.MAIL_ENCRYPTION !== 'ssl',
    auth: { user: env.MAIL_USERNAME, pass: env.MAIL_PASSWORD },
    connectionTimeout: 10000,
    socketTimeout: 10000,
  });

  await transporter.sendMail({
    ...message,
    from: { name: env.MAIL_FROM_NAME || 'Hubin Apps', address: env.MAIL_FROM_ADDRESS },
  });
}

module.exports = { sendResetPasswordEmail, buildResetEmail };
