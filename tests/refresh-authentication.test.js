const test = require('node:test');
const assert = require('node:assert/strict');
const loadWithMocks = require('./load-with-mocks');
const HttpError = require('../utils/HttpError');
const { createRefreshAuthentication } = loadWithMocks('middlewares/RefreshAuthentication.js', {
  '../models': { User: { findOne: () => assert.fail('Unexpected real database lookup') } },
  '../utils/JWT': {
    decodedRefreshToken: () => assert.fail('Unexpected real refresh verification'),
    decodedAccessToken: () => assert.fail('Unexpected real access verification'),
  },
  '../utils/HttpError': HttpError,
});

const user = { id: 'user-a', username: 'demo', roles: [{ role_name: 'Hubin' }] };
function run({ cookie, header, active = user, refreshId = 'user-a', accessId = 'user-a', expired = false, dbError = false } = {}) {
  const req = { cookies: { refreshToken: cookie }, get: () => header };
  const middleware = createRefreshAuthentication({
    findUser: async () => { if (dbError) throw new Error('Database unavailable'); return active; },
    verifyRefresh: () => { if (expired) throw new Error('Expired'); return { data: { id: refreshId } }; },
    verifyAccess: () => ({ data: { id: accessId } }),
  });
  return new Promise(resolve => middleware(req, {}, error => resolve({ error, user: req.refreshUser })));
}

test('reload restores session with valid cookie alone and current database role', async () => {
  const result = await run({ cookie: 'mock' });
  assert.equal(result.error, undefined);
  assert.equal(result.user.role, 'Hubin');
});
test('missing refresh cookie returns 401', async () => assert.equal((await run()).error.status, 401));
test('expired refresh cookie returns 401', async () => assert.equal((await run({ cookie: 'mock', expired: true })).error.status, 401));
test('deleted account cannot refresh', async () => assert.equal((await run({ cookie: 'mock', active: null })).error.status, 401));
test('old client access token must match refresh identity', async () => {
  assert.equal((await run({ cookie: 'mock', header: 'Bearer mock', accessId: 'other-user' })).error.status, 401);
  assert.equal((await run({ cookie: 'mock', header: 'Bearer mock' })).error, undefined);
});
test('database failure is not misrepresented as an expired session', async () => assert.equal((await run({ cookie: 'mock', dbError: true })).error.message, 'Database unavailable'));
