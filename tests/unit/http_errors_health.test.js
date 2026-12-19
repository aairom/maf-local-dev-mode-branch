'use strict';
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { load, tmpDir } = require('../helpers/load');
const h = load('utils/httpsRequest');
const { ErrorDocumentationService, getErrorDocumentationService } = load('services/ErrorDocumentationService');
const docs = load('services/errorDocs/errorDocumentation');
const { HealthCheckRegistry } = load('services/HealthCheckRegistry');
const { HealthCheckRunner } = load('services/HealthCheckRunner');

describe('httpsRequest (local http server)', () => {
  let server, base;
  before(async () => {
    server = http.createServer((req, res) => {
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => {
        const body = Buffer.concat(chunks).toString();
        const send = (code, obj, raw) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(raw ?? JSON.stringify(obj)); };
        switch (req.url) {
          case '/ok': return send(200, { method: req.method, body, ct: req.headers['content-type'] });
          case '/401': return send(401, {});
          case '/403': return send(403, {});
          case '/302': res.writeHead(302, { Location: '/x' }); return res.end();
          case '/500': return send(500, null, 'boom');
          case '/204': res.writeHead(204); return res.end();
          case '/badjson': return send(200, null, '{nope');
          case '/file': res.writeHead(200); return res.end('FILEDATA');
          default: return send(404, {}, 'nf');
        }
      });
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    base = `http://127.0.0.1:${server.address().port}`;
  });
  after(() => new Promise((r) => server.close(r)));

  it('httpsGet returns parsed JSON', async () => {
    assert.equal((await h.httpsGet(`${base}/ok`)).method, 'GET');
  });
  it('httpsPost sends a JSON body with content-type', async () => {
    const r = await h.httpsPost(`${base}/ok`, { a: 1 });
    assert.equal(r.method, 'POST');
    assert.equal(r.body, '{"a":1}');
    assert.equal(r.ct, 'application/json');
  });
  it('httpsPut sends PUT', async () => assert.equal((await h.httpsPut(`${base}/ok`, {})).method, 'PUT'));
  it('httpsDelete returns {} on 204', async () => assert.deepEqual(await h.httpsDelete(`${base}/204`), {}));
  for (const code of [401, 403, 302]) {
    it(`HTTP ${code} raises AuthenticationError with the status code`, async () => {
      await assert.rejects(h.httpsGet(`${base}/${code}`), (e) => e instanceof h.AuthenticationError && e.statusCode === code && e.shouldRetry === true);
    });
  }
  it('HTTP 500 raises a plain Error that includes the body', async () => {
    await assert.rejects(h.httpsGet(`${base}/500`), (e) => !(e instanceof h.AuthenticationError) && /HTTP 500/.test(e.message) && /boom/.test(e.message));
  });
  it('invalid JSON rejects with a parse error', async () => {
    await assert.rejects(h.httpsGet(`${base}/badjson`), /Failed to parse JSON/);
  });
  it('connection refused rejects', async () => {
    await assert.rejects(h.httpsGet('http://127.0.0.1:1/x'));
  });
  it('httpsDownloadFile writes the file and returns true', async () => {
    const t = tmpDir();
    try {
      const out = path.join(t.dir, 'f.bin');
      assert.equal(await h.httpsDownloadFile(`${base}/file`, {}, out), true);
      assert.equal(fs.readFileSync(out, 'utf8'), 'FILEDATA');
    } finally { t.cleanup(); }
  });
  it('httpsDownloadFile returns false on HTTP error', async () => {
    assert.equal(await h.httpsDownloadFile(`${base}/500`, {}, '/tmp/never'), false);
  });
  it('AuthenticationError defaults shouldRetry=true and has the right name', () => {
    const e = new h.AuthenticationError('x', 401);
    assert.equal(e.name, 'AuthenticationError');
    assert.equal(e.shouldRetry, true);
  });
  it('B2: TLS certificate validation must not be hard-disabled',
    { todo: 'B2 open: rejectUnauthorized:false is hard-coded (httpsRequest.js:86)' }, () => {
      const src = fs.readFileSync(path.join(require('../helpers/load').OUT, 'utils', 'httpsRequest.js'), 'utf8');
      assert.doesNotMatch(src, /rejectUnauthorized:\s*false/);
    });
});

describe('ErrorDocumentationService', () => {
  const svc = new ErrorDocumentationService();
  it('classifies HTTP status codes', () => {
    const cases = { 400: 'VALIDATION_ERROR', 401: 'AUTH_ERROR', 403: 'PERMISSION_ERROR', 404: 'NOT_FOUND_ERROR',
      409: 'CONFLICT_ERROR', 500: 'SERVER_ERROR', 502: 'SERVER_ERROR', 503: 'SERVICE_UNAVAILABLE_ERROR', 504: 'SERVER_ERROR' };
    for (const [status, type] of Object.entries(cases)) {
      assert.equal(svc.classifyError({ status: Number(status) }), type, `status ${status}`);
    }
  });
  it('classifies every network error code as NETWORK_ERROR', () => {
    for (const code of docs.NETWORK_ERROR_CODES) { assert.equal(svc.classifyError({ code }), 'NETWORK_ERROR', code); }
  });
  it('classifies timeouts by message', () => {
    for (const m of ['Request timeout', 'operation timed out', 'ETIMEDOUT here']) {
      assert.equal(svc.classifyError(new Error(m)), 'TIMEOUT_ERROR', m);
    }
  });
  it('classifies authentication errors by message/name', () => {
    assert.equal(svc.classifyError(new Error('Unauthorized')), 'AUTH_ERROR');
    const e = new Error('x'); e.name = 'AuthenticationError';
    assert.equal(svc.classifyError(e), 'AUTH_ERROR');
  });
  it('falls back to UNKNOWN_ERROR, also for null/undefined', () => {
    assert.equal(svc.classifyError(new Error('weird')), 'UNKNOWN_ERROR');
    assert.equal(svc.classifyError(null), 'UNKNOWN_ERROR');
    assert.equal(svc.classifyError(undefined), 'UNKNOWN_ERROR');
  });
  it('B13: "session" in an unrelated message is not an auth error',
    { todo: 'B13 open: any "session"/"401" substring is classed AUTH_ERROR' }, () => {
      assert.notEqual(svc.classifyError(new Error('Terminal session closed normally')), 'AUTH_ERROR');
    });
  it('extractErrorCode prefers code, then errorCode, then status', () => {
    assert.equal(svc.extractErrorCode({ code: 'E1', errorCode: 'E2', status: 500 }), 'E1');
    assert.equal(svc.extractErrorCode({ errorCode: 'E2' }), 'E2');
    assert.equal(svc.extractErrorCode({ status: 500 }), '500');
    assert.equal(svc.extractErrorCode({}), undefined);
  });
  it('formatNotificationMessage appends operation/endpoint/status/code', () => {
    const msg = svc.formatNotificationMessage({ message: 'M' }, { operation: 'op', endpoint: '/e', statusCode: 500, errorCode: 'X' });
    assert.equal(msg, 'M\n\nop - /e\n\nHTTP Status: 500\nError Code: X');
    assert.equal(svc.formatNotificationMessage({ message: 'M' }, {}), 'M');
  });
  it('every ErrorType has documentation with title, message and description', () => {
    for (const type of Object.values(docs.ErrorType)) {
      const d = svc.getErrorDocumentation(type);
      assert.ok(d && d.title && d.message && d.description, type);
    }
  });
  it('B23: every ErrorType has a documentation URL', { todo: 'B23 open: NOT_FOUND_ERROR.docUrl is empty' }, () => {
    for (const type of Object.values(docs.ErrorType)) {
      assert.ok(svc.getErrorDocumentation(type).docUrl, type);
    }
  });
  it('getErrorDocumentationService is a singleton', () => {
    assert.equal(getErrorDocumentationService(), getErrorDocumentationService());
  });
});

describe('HealthCheck registry + runner', () => {
  const check = (id, status, fn) => ({ id, label: id.toUpperCase(), run: fn || (async () => ({ id, label: id, status, detail: 'd' })) });

  it('registry is a singleton; register/getAll/reset work and getAll returns a copy', () => {
    const r = HealthCheckRegistry.instance;
    assert.equal(r, HealthCheckRegistry.instance);
    r.reset();
    r.register(check('a', 'pass'));
    const all = r.getAll();
    all.push('junk');
    assert.equal(r.getAll().length, 1);
    r.reset();
    assert.equal(r.getAll().length, 0);
  });
  it('runner returns results in input order', async () => {
    const slow = check('slow', 'pass', () => new Promise((res) => setTimeout(() => res({ id: 'slow', status: 'pass' }), 30)));
    const fast = check('fast', 'warn');
    const results = await new HealthCheckRunner().runAll([slow, fast]);
    assert.deepEqual(results.map((x) => x.id), ['slow', 'fast']);
  });
  it('runner converts a throwing check into a fail result and keeps the others', async () => {
    const bad = check('bad', 'pass', async () => { throw new Error('kaboom'); });
    const results = await new HealthCheckRunner().runAll([bad, check('good', 'pass')]);
    assert.equal(results[0].status, 'fail');
    assert.match(results[0].detail, /kaboom/);
    assert.equal(results[1].status, 'pass');
  });
  it('runner handles non-Error throws and an empty list', async () => {
    const r = await new HealthCheckRunner().runAll([check('s', 'pass', async () => { throw 'str'; })]);
    assert.match(r[0].detail, /str/);
    assert.deepEqual(await new HealthCheckRunner().runAll([]), []);
  });
  it('integration: registry checks feed the runner', async () => {
    const reg = HealthCheckRegistry.instance;
    reg.reset();
    reg.register(check('x', 'pass'));
    reg.register(check('y', 'fail'));
    const res = await new HealthCheckRunner().runAll(reg.getAll());
    assert.deepEqual(res.map((r) => r.status), ['pass', 'fail']);
    reg.reset();
  });
});
