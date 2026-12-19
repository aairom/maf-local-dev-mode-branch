'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { load, fakeSecrets, fakeContext } = require('../helpers/load');
const { SessionManager } = load('auth/SessionManager');
const { ConnectionMetadataStore } = load('auth/ConnectionMetadataStore');

const session = (id = 's1', extra = {}) => ({
  id, accessToken: 'at', masUrl: 'https://mas.example.com', tokenExpiry: Date.now() + 1000,
  account: { id: 'u', label: 'User' }, scopes: ['openid'], ...extra
});

describe('SessionManager', () => {
  it('stores and reads back a full session', async () => {
    const sm = new SessionManager({ secrets: fakeSecrets() });
    const s = session('s1', { refreshToken: 'rt', codeVerifier: 'cv', nickname: 'Dev' });
    await sm.storeSession(s);
    assert.deepEqual(await sm.getSession('s1'), s);
  });
  it('omits refreshToken/codeVerifier when not provided', async () => {
    const sm = new SessionManager({ secrets: fakeSecrets() });
    await sm.storeSession(session());
    const got = await sm.getSession('s1');
    assert.equal(got.refreshToken, undefined);
    assert.equal(got.codeVerifier, undefined);
  });
  it('returns null for an unknown session', async () => {
    assert.equal(await new SessionManager({ secrets: fakeSecrets() }).getSession('nope'), null);
  });
  it('returns null when required fields are missing', async () => {
    const secrets = fakeSecrets();
    const sm = new SessionManager({ secrets });
    await sm.storeSession(session());
    secrets.map.delete(sm.getAccessTokenKey('s1'));
    assert.equal(await sm.getSession('s1'), null);
  });
  it('returns null for corrupted user-info JSON (error is swallowed)', async () => {
    const secrets = fakeSecrets();
    const sm = new SessionManager({ secrets });
    await sm.storeSession(session());
    secrets.map.set(sm.getUserInfoKey('s1'), '{not json');
    assert.equal(await sm.getSession('s1'), null);
  });
  it('returns null when tokenExpiry is not numeric', async () => {
    const secrets = fakeSecrets();
    const sm = new SessionManager({ secrets });
    await sm.storeSession(session());
    secrets.map.set(sm.getTokenExpiryKey('s1'), 'abc');
    assert.equal(await sm.getSession('s1'), null);
  });
  it('does not duplicate ids in the session list', async () => {
    const sm = new SessionManager({ secrets: fakeSecrets() });
    await sm.storeSession(session());
    await sm.storeSession(session());
    assert.deepEqual(await sm.getSessionIds(), ['s1']);
  });
  it('getAllSessions skips corrupted entries', async () => {
    const secrets = fakeSecrets();
    const sm = new SessionManager({ secrets });
    await sm.storeSession(session('a'));
    await sm.storeSession(session('b'));
    secrets.map.delete(sm.getInstanceUrlKey('b'));
    assert.deepEqual((await sm.getAllSessions()).map((s) => s.id), ['a']);
  });
  it('getAllSessions is [] with no sessions', async () => {
    assert.deepEqual(await new SessionManager({ secrets: fakeSecrets() }).getAllSessions(), []);
  });
  it('updateSession replaces the access token', async () => {
    const sm = new SessionManager({ secrets: fakeSecrets() });
    await sm.storeSession(session());
    await sm.updateSession(session('s1', { accessToken: 'new' }));
    assert.equal((await sm.getSession('s1')).accessToken, 'new');
  });
  it('removeSession deletes every secret and the list entry', async () => {
    const secrets = fakeSecrets();
    const sm = new SessionManager({ secrets });
    await sm.storeSession(session('s1', { refreshToken: 'rt' }));
    await sm.removeSession('s1');
    assert.equal(secrets.map.size, 0);
    assert.equal(await sm.sessionExists('s1'), false);
  });
  it('clearAllSessions removes everything', async () => {
    const secrets = fakeSecrets();
    const sm = new SessionManager({ secrets });
    await sm.storeSession(session('a'));
    await sm.storeSession(session('b'));
    await sm.clearAllSessions();
    assert.equal(secrets.map.size, 0);
  });
  it('wraps storage failures in a descriptive error', async () => {
    const sm = new SessionManager({ secrets: fakeSecrets((k) => k.endsWith('access-token')) });
    await assert.rejects(sm.storeSession(session()), /Failed to store session: secret store failure/);
  });
  it('uses stable per-session secret keys', () => {
    const sm = new SessionManager({ secrets: fakeSecrets() });
    assert.equal(sm.getAccessTokenKey('x'), 'mas-session-x-access-token');
    assert.equal(sm.getUserInfoKey('x'), 'mas-session-x-user-info');
  });
  it('B12: surfaces corruption instead of silently returning null',
    { todo: 'B12 open: getSession swallows all errors' }, async () => {
      const secrets = fakeSecrets();
      const sm = new SessionManager({ secrets });
      await sm.storeSession(session());
      secrets.map.set(sm.getUserInfoKey('s1'), '{not json');
      await assert.rejects(sm.getSession('s1'));
    });
});

describe('ConnectionMetadataStore', () => {
  const meta = (id = 'c1', extra = {}) => ({
    id, nickname: 'Dev', masUrl: 'https://mas.example.com', authMethod: 'oidc',
    createdAt: 1, lastModified: 1, isValid: true, ...extra
  });

  it('saves and reads metadata, stamping lastModified', async () => {
    const store = new ConnectionMetadataStore(fakeContext());
    await store.saveMetadata(meta());
    const got = await store.getMetadata('c1');
    assert.equal(got.nickname, 'Dev');
    assert.ok(got.lastModified > 1);
  });
  it('migrates legacy records: allowSelfSignedCerts defaults to false', async () => {
    const store = new ConnectionMetadataStore(fakeContext());
    await store.saveMetadata(meta());
    assert.equal((await store.getMetadata('c1')).allowSelfSignedCerts, false);
  });
  it('getMetadata returns null for unknown id', async () => {
    assert.equal(await new ConnectionMetadataStore(fakeContext()).getMetadata('zz'), null);
  });
  it('getAllMetadata lists everything / [] when empty', async () => {
    const store = new ConnectionMetadataStore(fakeContext());
    assert.deepEqual(await store.getAllMetadata(), []);
    await store.saveMetadata(meta('a'));
    await store.saveMetadata(meta('b'));
    assert.equal((await store.getAllMetadata()).length, 2);
  });
  it('updateMetadata merges updates but never changes the id', async () => {
    const store = new ConnectionMetadataStore(fakeContext());
    await store.saveMetadata(meta());
    await store.updateMetadata('c1', { nickname: 'Prod', id: 'hijack' });
    const got = await store.getMetadata('c1');
    assert.equal(got.nickname, 'Prod');
    assert.equal(got.id, 'c1');
  });
  it('updateMetadata on a missing id rejects', async () => {
    await assert.rejects(new ConnectionMetadataStore(fakeContext()).updateMetadata('x', {}), /not found: x/);
  });
  it('deleteMetadata removes; deleting a missing id is a no-op', async () => {
    const store = new ConnectionMetadataStore(fakeContext());
    await store.saveMetadata(meta());
    await store.deleteMetadata('c1');
    assert.equal(await store.hasMetadata('c1'), false);
    await store.deleteMetadata('c1');
  });
  it('migrateExistingSessions creates metadata once and derives nickname/auth method', async () => {
    const store = new ConnectionMetadataStore(fakeContext());
    const sessions = [
      { id: 'a', masUrl: 'http://localhost:8080', scopes: ['openid'] },
      { id: 'b', masUrl: 'https://x.fyre.ibm.com', scopes: ['apikey'] },
      { id: 'c', masUrl: 'https://mas.example.com', scopes: [] }
    ];
    assert.equal(await store.migrateExistingSessions(sessions), 3);
    assert.equal(await store.migrateExistingSessions(sessions), 0);
    assert.equal((await store.getMetadata('a')).nickname, 'Local Dev');
    assert.equal((await store.getMetadata('b')).nickname, 'Fyre Dev');
    assert.equal((await store.getMetadata('b')).authMethod, 'apikey');
    assert.equal((await store.getMetadata('c')).nickname, 'Mas');
    assert.equal((await store.getMetadata('c')).authMethod, 'oidc');
  });
  it('export then import into an empty store round-trips', async () => {
    const a = new ConnectionMetadataStore(fakeContext());
    await a.saveMetadata(meta('a'));
    const json = await a.exportMetadata();
    const b = new ConnectionMetadataStore(fakeContext());
    assert.equal(await b.importMetadata(json), 1);
    assert.ok(await b.getMetadata('a'));
  });
  it('import skips existing ids and invalid records', async () => {
    const store = new ConnectionMetadataStore(fakeContext());
    await store.saveMetadata(meta('a'));
    const json = JSON.stringify({ version: 1, connections: { a: meta('a'), bad: { id: 'bad' }, ok: meta('ok') } });
    assert.equal(await store.importMetadata(json), 1);
  });
  it('import rejects bad JSON, wrong version, and missing connections', async () => {
    const store = new ConnectionMetadataStore(fakeContext());
    await assert.rejects(store.importMetadata('{oops'), /Failed to import/);
    await assert.rejects(store.importMetadata('{"version":99,"connections":{}}'), /Incompatible schema version/);
    await assert.rejects(store.importMetadata('{"version":1}'), /missing or invalid connections/);
  });
  it('clearAllMetadata empties the store', async () => {
    const store = new ConnectionMetadataStore(fakeContext());
    await store.saveMetadata(meta());
    await store.clearAllMetadata();
    assert.deepEqual(await store.getAllMetadata(), []);
  });
  it('save wraps storage failures', async () => {
    const ctx = fakeContext();
    ctx.globalState.update = async () => { throw new Error('disk full'); };
    await assert.rejects(new ConnectionMetadataStore(ctx).saveMetadata(meta()), /Failed to save connection metadata: disk full/);
  });
  it('integration: SessionManager sessions feed ConnectionMetadataStore migration', async () => {
    const ctx = fakeContext();
    const sm = new SessionManager(ctx);
    const store = new ConnectionMetadataStore(ctx);
    await sm.storeSession(session('s1'));
    await sm.storeSession(session('s2', { scopes: ['apikey'] }));
    assert.equal(await store.migrateExistingSessions(await sm.getAllSessions()), 2);
    assert.equal((await store.getMetadata('s2')).authMethod, 'apikey');
  });
});
