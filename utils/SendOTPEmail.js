const nodemailer = require('nodemailer');

async function sendResetPasswordEmail(toEmail, otp, resetUrl) {
  const transporter = nodemailer.createTransport({
    host: process.env.MAIL_HOST,
    port: Number(process.env.MAIL_PORT),
    secure: process.env.MAIL_ENCRYPTION === 'ssl',
    auth: {
      user: process.env.MAIL_USERNAME,
      pass: process.env.MAIL_PASSWORD
    },
    tls: {
      rejectUnauthorized: false
    }
  });

  const mailOptions = {
    from: `"${process.env.MAIL_FROM_NAME}" <${process.env.MAIL_FROM_ADDRESS}>`,
    to: toEmail,
    subject: 'Reset Password OTP',
    html: `
      <p>Berikut adalah kode OTP Anda: <b>${otp}</b></p>
      <p>Silakan klik link berikut untuk reset password:</p>
      <a href="${resetUrl}">${resetUrl}</a>
      <p>Kode OTP berlaku selama 1 jam.</p>
    `
  };

  await transporter.sendMail(mailOptions);
}

module.exports = { sendResetPasswordEmail };
