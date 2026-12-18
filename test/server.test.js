'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { createServer } = require('../server.js');

test('server: /api/health, /, and path traversal guard', async () => {
  const server = createServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const h = await fetch(`${base}/api/health`);
    assert.equal(h.status, 200);
    assert.deepEqual(await h.json(), { ok: true });

    const i = await fetch(`${base}/`);
    assert.equal(i.status, 200);
    assert.match(i.headers.get('content-type'), /text\/html/);

    const t = await fetch(`${base}/..%2f..%2fwindows%2fwin.ini`);
    assert.ok(t.status === 403 || t.status === 404, `expected guard, got ${t.status}`);
  } finally {
    server.close();
  }
});