'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('../helpers/load');
const u = load('utils/urlValidation');

describe('urlValidation', () => {
  describe('validateMasUrl', () => {
    it('accepts a plain https URL unchanged', () => {
      const r = u.validateMasUrl('https://mas.example.com');
      assert.equal(r.isValid, true);
      assert.equal(r.sanitizedUrl, 'https://mas.example.com');
      assert.ok(!r.warnings || r.warnings.length === 0);
    });
    it('rejects an empty string', () => {
      const r = u.validateMasUrl('');
      assert.equal(r.isValid, false);
      assert.match(r.error, /empty/i);
    });
    it('strips a trailing slash', () => {
      assert.equal(u.validateMasUrl('http://mas.example.com/').sanitizedUrl, 'http://mas.example.com');
    });
    it('strips a /maximo suffix and warns', () => {
      const r = u.validateMasUrl('https://mas.example.com/maximo/');
      assert.equal(r.sanitizedUrl, 'https://mas.example.com');
      assert.ok(r.warnings.some((w) => /maximo/.test(w)));
    });
    it('adds http:// to a bare host and warns', () => {
      const r = u.validateMasUrl('mas.example.com');
      assert.equal(r.sanitizedUrl, 'http://mas.example.com');
      assert.ok(r.warnings.length > 0);
    });
    it('warns for localhost', () => {
      const r = u.validateMasUrl('http://localhost:8080');
      assert.equal(r.isValid, true);
      assert.ok(r.warnings.some((w) => /localhost/.test(w)));
    });
    it('rejects a URL without host', () => assert.equal(u.validateMasUrl('https://').isValid, false));
    it('rejects a host containing a space', () => assert.equal(u.validateMasUrl('https://a b.com').isValid, false));
    it('rejects free text', () => assert.equal(u.validateMasUrl('not a url').isValid, false));
    it('rejects port 0', () => assert.equal(u.validateMasUrl('http://h.com:0').isValid, false));

    // ---- known bugs (documented in docs/BUG-REPORT.md) ----
    it('B3: rejects non-http(s) protocols such as ftp://', { todo: 'B3 open: ftp://h.com becomes http://ftp//h.com' }, () => {
      assert.equal(u.validateMasUrl('ftp://h.com').isValid, false);
    });
    it('B4: keeps a legitimate path with repeated segments', { todo: 'B4 open: /a/b/a is collapsed to /a/b' }, () => {
      assert.equal(u.validateMasUrl('https://h.com/a/b/a').sanitizedUrl, 'https://h.com/a/b/a');
    });
    it('B5: strips /Maximo case-insensitively', { todo: 'B5 open: suffix match is case-sensitive' }, () => {
      assert.equal(u.validateMasUrl('https://h.com/Maximo').sanitizedUrl, 'https://h.com');
    });
    it('B5: warns for the IPv6 loopback [::1]', { todo: 'B5 open: no localhost warning for [::1]' }, () => {
      assert.ok((u.validateMasUrl('http://[::1]:80/').warnings || []).length > 0);
    });
    it('B18: returns {isValid:false} for null instead of throwing', { todo: 'B18 open: TypeError on null.trim()' }, () => {
      assert.equal(u.validateMasUrl(null).isValid, false);
    });
  });

  describe('parseMasUrl / buildMasUrl', () => {
    it('parses components', () => {
      assert.deepEqual(u.parseMasUrl('https://h.com:8443/p'),
        { protocol: 'https', hostname: 'h.com', port: 8443, path: '/p', fullUrl: 'https://h.com:8443/p' });
    });
    it('builds a URL with port and path', () => {
      assert.equal(u.buildMasUrl({ protocol: 'https', hostname: 'h.com', port: 8443, path: '/p' }).sanitizedUrl, 'https://h.com:8443/p');
    });
    it('builds a URL without optional parts', () => {
      assert.equal(u.buildMasUrl({ protocol: 'https', hostname: 'h.com' }).sanitizedUrl, 'https://h.com');
    });
    it('rejects port 0', () => {
      assert.equal(u.buildMasUrl({ protocol: 'http', hostname: 'h', port: 0 }).isValid, false);
    });
    it('build(parse(x)) round-trips', () => {
      const parsed = u.parseMasUrl('https://h.com:8443/p');
      assert.equal(u.buildMasUrl(parsed).sanitizedUrl, parsed.fullUrl);
    });
  });

  describe('areUrlsEquivalent / suggestUrlCorrections / formatUrlForDisplay', () => {
    it('ignores case and trailing slash', () => assert.equal(u.areUrlsEquivalent('https://H.com/', 'https://h.com'), true));
    it('distinguishes different hosts', () => assert.equal(u.areUrlsEquivalent('https://a.com', 'https://b.com'), false));
    it('suggests both schemes for a bare host', () => {
      assert.deepEqual(u.suggestUrlCorrections('mas.example.com'), ['http://mas.example.com', 'https://mas.example.com']);
    });
    it('formats for display without scheme and slash', () => assert.equal(u.formatUrlForDisplay('https://h.com/'), 'h.com'));
  });
});
