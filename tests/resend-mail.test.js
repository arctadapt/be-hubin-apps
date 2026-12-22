const test = require('node:test');
const assert = require('node:assert/strict');
const loadWithMocks = require('./load-with-mocks');
const { sendResetPasswordEmail, buildResetEmail } = loadWithMocks('utils/SendOTPEmail.js', {
  nodemailer: { createTransport: () => assert.fail('Unexpected SMTP connection') },
});

const env = { MAIL_MAILER: 'resend', RESEND_API_KEY: 're_mock_not_real', RESEND_FROM_EMAIL: 'Hubin Apps <sender@example.com>' };
const url = 'https://example.com/reset-password/mock-token';

test('Resend sends reset OTP through HTTPS without SMTP', async () => {
  let called = false;
  await sendResetPasswordEmail('alumni@example.com', '123456', url, {
    env,
    fetch: async (endpoint, request) => {
      called = true;
      assert.equal(endpoint, 'https://api.resend.com/emails');
      assert.equal(request.method, 'POST');
      assert.equal(request.headers.Authorization, 'Bearer re_mock_not_real');
      const body = JSON.parse(request.body);
      assert.deepEqual(body.to, ['alumni@example.com']);
      assert.equal(body.from, env.RESEND_FROM_EMAIL);
      assert.match(body.text, /123456/);
      assert.ok(body.html.includes(url));
      return { ok: true };
    },
  });
  assert.equal(called, true);
});

test('Resend rejects missing configuration without sending', async () => {
  await assert.rejects(sendResetPasswordEmail('alumni@example.com', '123456', url, {
    env: { MAIL_MAILER: 'resend' },
    fetch: async () => assert.fail('unexpected request'),
  }), /configuration is incomplete/);
});

test('Resend errors do not disclose provider response', async () => {
  await assert.rejects(sendResetPasswordEmail('alumni@example.com', '123456', url, {
    env, fetch: async () => ({ ok: false, status: 403 }),
  }), /HTTP 403/);
});

test('Reset email rejects unsupported URL protocols and escapes HTML', () => {
  assert.throws(() => buildResetEmail('alumni@example.com', '123456', 'javascript:alert(1)'), /Invalid reset URL/);
  assert.ok(buildResetEmail('alumni@example.com', '<otp>', url).html.includes('&lt;otp&gt;'));
});
