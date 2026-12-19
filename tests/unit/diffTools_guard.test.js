'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('../helpers/load');
const { AWArtifactUtility: A } = load('diff-tools/AWArtifactUtility');
const { PropertyChange: P } = load('diff-tools/PropertyChange');
const { FileProtectionGuard } = load('services/FileProtectionGuard');

describe('AWArtifactUtility', () => {
  it('parseString builds a non-compact element tree', () => {
    const t = A.parseString('<a x="1"><b/></a>');
    assert.equal(t.elements[0].name, 'a');
    assert.equal(t.elements[0].attributes.x, '1');
    assert.equal(t.elements[0].elements[0].name, 'b');
  });
  it('parseString throws on malformed XML', () => {
    assert.throws(() => A.parseString('<a><b></a>'));
  });
  it('replaceSpecialCharsForXML replaces every occurrence', () => {
    assert.equal(A.replaceSpecialCharsForXML('a-b-c', '-', '+'), 'a+b+c');
  });
  it('replaceSpecialCharsForXML is a no-op for empty input/pattern/replacement', () => {
    assert.equal(A.replaceSpecialCharsForXML('', 'a', 'b'), '');
    assert.equal(A.replaceSpecialCharsForXML('abc', '', 'b'), 'abc');
    assert.equal(A.replaceSpecialCharsForXML('abc', 'a', ''), 'abc');
  });
  it('handleSpecialChars encodes the copyright sign', () => {
    assert.equal(A.handleSpecialChars('\u00a9'), '&#169;');
  });
  it('handleSpecialChars leaves plain text alone', () => {
    assert.equal(A.handleSpecialChars('hello'), 'hello');
  });
  it('B1: handleSpecialChars escapes &, <, > and "', { todo: 'B1 open: the escape calls are no-ops' }, () => {
    assert.equal(A.handleSpecialChars('a&b'), 'a&amp;b');
    assert.equal(A.handleSpecialChars('a<b'), 'a&lt;b');
    assert.equal(A.handleSpecialChars('say "hi"'), 'say &quot;hi&quot;');
  });
  it('B19: fixXml escapes a raw "<" inside an attribute value',
    { todo: 'B19 open: fixXml pushes a literal "<" instead of an entity' }, () => {
      assert.match(A.fixXml('<a v="1<2"/>'), /v="1&lt;2"/);
    });
  it('fixXml leaves well-formed XML untouched', () => {
    assert.equal(A.fixXml('<a v="1"/>'), '<a v="1"/>');
  });
});

describe('PropertyChange', () => {
  it('parses <set>', () => {
    assert.deepEqual({ ...P.fromElement({ name: 'set', attributes: { property: 'p', value: 'v' } }) },
      { removeProperty: false, property: 'p', id: null, value: 'v' });
  });
  it('parses <clear> as a removal', () => {
    const c = P.fromElement({ name: 'clear', attributes: { property: 'p' } });
    assert.equal(c.removeProperty, true);
    assert.equal(c.value, null);
  });
  it('is case-insensitive on the command name', () => {
    assert.equal(P.fromElement({ name: 'SET', attributes: { property: 'p', value: 'v' } }).value, 'v');
  });
  it('parses <set-tag-value> using trimmed first text child', () => {
    const c = P.fromElement({ name: 'set-tag-value', elements: [{ type: 'text', text: ' hi ' }] });
    assert.equal(c.property, 'set-tag-value');
    assert.equal(c.value, 'hi');
  });
  it('set-tag-value with no children yields null value', () => {
    assert.equal(P.fromElement({ name: 'set-tag-value' }).value, null);
  });
  it('throws a descriptive error for unknown commands', () => {
    assert.throws(() => P.fromElement({ name: 'zap' }), /Unknown update property command of 'zap'/);
  });
  it('toString is property.id', () => assert.equal(new P(false, 'p', 'i', 'v').toString(), 'p.i'));
});

describe('FileProtectionGuard path helpers', () => {
  const g = new FileProtectionGuard({}, {});
  it('isInIbmConfig matches paths under <project>/ibm-config (Windows separators too)', () => {
    assert.equal(g.isInIbmConfig('/p/ibm-config/x.json', '/p'), true);
    assert.equal(g.isInIbmConfig('C:\\p\\ibm-config\\x.json', 'C:\\p'), true);
    assert.equal(g.isInIbmConfig('/p/src/x.json', '/p'), false);
  });
  it('isPackageJson matches only the root package.json', () => {
    assert.equal(g.isPackageJson('/p/package.json', '/p'), true);
    assert.equal(g.isPackageJson('/p/sub/package.json', '/p'), false);
  });
  it('isInIbmConfig has a prefix-match weakness for sibling dirs',
    { todo: 'B20 open: "/p/ibm-config-backup/x" is treated as protected' }, () => {
      assert.equal(g.isInIbmConfig('/p/ibm-config-backup/x', '/p'), false);
    });
});
