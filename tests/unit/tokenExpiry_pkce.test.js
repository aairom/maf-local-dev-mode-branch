'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('../helpers/load');
const t = load('auth/tokenExpiry');
const pkce = load('utils/pkce');

describe('tokenExpiry', () => {
  it('apikey tokens expire far in the future', () => {
    assert.ok(t.getTokenExpiry('apikey') > Date.now() + 365 * 86400e3);
  });
  it('oidc token expiry = now + expiresIn seconds', () => {
    const exp = t.getTokenExpiry('oidc', 3600);
    assert.ok(exp > Date.now() + 3590e3 && exp <= Date.now() + 3600e3 + 50);
  });
  it('oidc requires expiresIn', () => {
    assert.throws(() => t.getTokenExpiry('oidc'), /expiresIn parameter is required/);
  });
  it('isTokenExpiring: past -> true, near -> true, far -> false', () => {
    assert.equal(t.isTokenExpiring(Date.now() - 1000), true);
    assert.equal(t.isTokenExpiring(Date.now() + 60e3), true);
    assert.equal(t.isTokenExpiring(Date.now() + 3600e3), false);
  });
  it('getExpiryDescription covers expired / hours / days / never', () => {
    assert.equal(t.getExpiryDescription(Date.now() - 1000), 'Expired');
    assert.equal(t.getExpiryDescription(Date.now() + 2 * 3600e3 + 5e3), 'Expires in 2 hours');
    assert.equal(t.getExpiryDescription(Date.now() + 3 * 86400e3 + 5e3), 'Expires in 3 days');
    assert.equal(t.getExpiryDescription(t.getTokenExpiry('apikey')), 'Never expires');
  });
  it('B8: describes an undefined expiry sanely', { todo: 'B8 open: returns "Expires in NaN seconds"' }, () => {
    assert.doesNotMatch(t.getExpiryDescription(undefined), /NaN/);
  });
  it('B9: treats a NaN expiry as expiring', { todo: 'B9 open: isTokenExpiring(NaN) === false' }, () => {
    assert.equal(t.isTokenExpiring(NaN), true);
  });
});

describe('pkce', () => {
  it('verifier has RFC 7636 length (43-128) and charset', () => {
    const ver = pkce.generateCodeVerifier();
    assert.ok(ver.length >= 43 && ver.length <= 128);
    assert.match(ver, /^[A-Za-z0-9\-._~]+$/);
  });
  it('verifiers are unique', () => {
    assert.notEqual(pkce.generateCodeVerifier(), pkce.generateCodeVerifier());
  });
  it('challenge matches the RFC 7636 appendix B test vector', () => {
    assert.equal(pkce.generateCodeChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'),
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  });
  it('challenge is base64url (no + / =)', () => {
    assert.match(pkce.generateCodeChallenge(pkce.generateCodeVerifier()), /^[A-Za-z0-9\-_]+$/);
  });
});
