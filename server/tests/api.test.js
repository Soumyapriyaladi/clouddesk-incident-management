const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../src/app');
const { computeSLA, SLA_HOURS } = require('../src/utils/sla');

// Ensure JWT_SECRET exists for token verification middleware tests
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test_secret_key_for_unit_tests_at_least_32_bytes_long';
}

function startTestServer() {
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function requestJson(baseUrl, path, options = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const body = options.body ? JSON.stringify(options.body) : null;
    const req = http.request(
      url,
      {
        method: options.method || 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(body ? { 'Content-Length': Buffer.byteLength(body) } : {}),
          ...(options.headers || {})
        }
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, json: JSON.parse(data) });
          } catch {
            resolve({ status: res.statusCode, raw: data });
          }
        });
      }
    );
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

// ---------- SLA Unit Tests ----------

test('SLA targets map expected hours per priority', () => {
  assert.equal(SLA_HOURS.Critical, 4);
  assert.equal(SLA_HOURS.High, 8);
  assert.equal(SLA_HOURS.Medium, 24);
  assert.equal(SLA_HOURS.Low, 72);
});

test('SLA marks active incident On Track within first 75% window', () => {
  const created = new Date('2026-01-01T00:00:00Z');
  const now = new Date('2026-01-01T01:00:00Z'); // 1h / 4h = 25%
  const sla = computeSLA({ priority: 'Critical', status: 'Open', createdAt: created }, now);
  assert.equal(sla.status, 'On Track');
  assert.equal(sla.isBreached, false);
  assert.equal(sla.isCompleted, false);
  assert.equal(sla.targetHours, 4);
});

test('SLA marks active incident At Risk at >=75% elapsed', () => {
  const created = new Date('2026-01-01T00:00:00Z');
  const now = new Date('2026-01-01T06:30:00Z'); // 6.5h / 8h = 81.25%
  const sla = computeSLA({ priority: 'High', status: 'In Progress', createdAt: created }, now);
  assert.equal(sla.status, 'At Risk');
  assert.equal(sla.isBreached, false);
});

test('SLA marks active overdue incident Breached', () => {
  const created = new Date('2026-01-01T00:00:00Z');
  const now = new Date('2026-01-02T05:00:00Z'); // 29h > 24h
  const sla = computeSLA({ priority: 'Medium', status: 'Assigned', createdAt: created }, now);
  assert.equal(sla.status, 'Breached');
  assert.equal(sla.isBreached, true);
  assert.equal(sla.isCompleted, false);
});

test('SLA marks resolved incident Met when resolved before due date', () => {
  const created = new Date('2026-01-01T00:00:00Z');
  const resolved = new Date('2026-01-01T03:00:00Z'); // 3h <= 4h
  const sla = computeSLA(
    { priority: 'Critical', status: 'Resolved', createdAt: created, resolvedAt: resolved },
    new Date('2026-01-10T00:00:00Z')
  );
  assert.equal(sla.status, 'Met');
  assert.equal(sla.isBreached, false);
  assert.equal(sla.isCompleted, true);
});

test('SLA marks closed incident Breached when resolved after due date', () => {
  const created = new Date('2026-01-01T00:00:00Z');
  const resolved = new Date('2026-01-05T00:00:00Z'); // 96h > 72h
  const sla = computeSLA(
    { priority: 'Low', status: 'Closed', createdAt: created, resolvedAt: resolved },
    new Date('2026-01-10T00:00:00Z')
  );
  assert.equal(sla.status, 'Breached');
  assert.equal(sla.isBreached, true);
  assert.equal(sla.isCompleted, true);
});

// ---------- HTTP API Guard & Validation Tests ----------

test('Express API health, 404, auth guards, and input validation', async (t) => {
  const { server, baseUrl } = await startTestServer();
  t.after(() => server.close());

  const health = await requestJson(baseUrl, '/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.json.status, 'OK');

  const notFound = await requestJson(baseUrl, '/api/does-not-exist');
  assert.equal(notFound.status, 404);
  assert.equal(notFound.json.error.message, 'Route not found');

  const protectedEndpoints = [
    ['GET', '/api/auth/me'],
    ['GET', '/api/dashboard/stats'],
    ['GET', '/api/incidents'],
    ['POST', '/api/incidents'],
    ['POST', '/api/incidents/507f1f77bcf86cd799439011/comments'],
    ['GET', '/api/users'],
    ['GET', '/api/users/agents']
  ];

  for (const [method, path] of protectedEndpoints) {
    const res = await requestJson(baseUrl, path, { method });
    assert.equal(res.status, 401, `${method} ${path} should require auth`);
  }

  const badToken = await requestJson(baseUrl, '/api/auth/me', {
    headers: { Authorization: 'Bearer not-a-real-jwt' }
  });
  assert.equal(badToken.status, 401);

  const badRegister = await requestJson(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: { name: 'A', email: 'bad', password: '123' }
  });
  assert.equal(badRegister.status, 400);

  const badLogin = await requestJson(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: '', password: '' }
  });
  assert.equal(badLogin.status, 400);
});
