'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('../helpers/load');
const v = load('utils/versionUtils');

describe('versionUtils', () => {
  describe('parseVersion', () => {
    it('parses major.minor.patch', () => {
      assert.deepEqual(v.parseVersion('9.1.21'), { major: 9, minor: 1, patch: 21, build: 0 });
    });
    it('defaults missing parts to 0', () => {
      assert.deepEqual(v.parseVersion('9'), { major: 9, minor: 0, patch: 0, build: 0 });
    });
    it('returns zeros for an empty string', () => {
      assert.deepEqual(v.parseVersion(''), { major: 0, minor: 0, patch: 0, build: 0 });
    });
    it('B6: handles a leading "v" prefix', { todo: 'B6 open: "v9.1" parses as major 0' }, () => {
      assert.equal(v.parseVersion('v9.1').major, 9);
    });
  });

  describe('compareVersions', () => {
    it('returns 0 for equal versions', () => assert.equal(v.compareVersions('9.1.0', '9.1.0'), 0));
    it('returns -1 / 1 for lower / higher', () => {
      assert.equal(v.compareVersions('9.0', '9.1'), -1);
      assert.equal(v.compareVersions('9.1', '9.0'), 1);
    });
    it('compares numerically, not lexically (9.10 > 9.9)', () => {
      assert.equal(v.compareVersions('9.10', '9.9'), 1);
    });
  });

  describe('sortVersions / getUniqueVersions', () => {
    it('sorts ascending numerically', () => {
      assert.deepEqual(v.sortVersions(['9.10.0', '9.2.0', '9.1.0']), ['9.1.0', '9.2.0', '9.10.0']);
    });
    it('removes duplicates', () => {
      assert.deepEqual(v.getUniqueVersions(['9.1.0', '9.1.0', '9.2.0']), ['9.1.0', '9.2.0']);
    });
    it('handles empty input', () => {
      assert.deepEqual(v.sortVersions([]), []);
      assert.deepEqual(v.getUniqueVersions([]), []);
    });
  });

  describe('findPreviousVersion / isValidPreviousVersion', () => {
    const list = ['9.0.0', '9.1.0', '9.2.0'];
    it('finds the version just below the current one', () => {
      assert.equal(v.findPreviousVersion(list, '9.2.0'), '9.1.0');
    });
    it('returns null when there is no previous version', () => {
      assert.equal(v.findPreviousVersion(['9.0.0', '9.1.0'], '9.0.0'), null);
    });
    it('accepts a valid candidate', () => {
      assert.equal(v.isValidPreviousVersion(list, '9.2.0', '9.1.0'), true);
    });
    it('rejects any candidate for an empty version list', () => {
      assert.equal(v.isValidPreviousVersion([], '9.1.21', '9.1.0'), false);
    });
  });

  describe('parseVersionRevision / formatVersionRevision', () => {
    it('treats a bare version as revision 0', () => {
      assert.deepEqual(v.parseVersionRevision('9.1.21'), { version: '9.1.21', revision: 0 });
    });
    it('returns null for an unparseable revision string', () => {
      assert.equal(v.parseVersionRevision('9.1-x'), null);
    });
    it('formats a non-zero revision as version-revision', () => {
      assert.equal(v.formatVersionRevision('9.1.21', 2), '9.1.21-2');
    });
    it('omits revision 0', () => assert.equal(v.formatVersionRevision('9.1.21', 0), '9.1.21'));
    it('round-trips', () => {
      assert.deepEqual(v.parseVersionRevision(v.formatVersionRevision('9.1.21', 3)), { version: '9.1.21', revision: 3 });
    });
  });

  describe('countPatchesBetween / validatePatchCount', () => {
    it('is 0 for identical versions', () => assert.equal(v.countPatchesBetween('9.1.5', '9.1.5'), 0));
    it('counts patch-level difference', () => assert.equal(v.countPatchesBetween('9.1.5', '9.1.9'), 4));
    it('accepts a small gap', () => {
      assert.deepEqual(v.validatePatchCount('9.1.0', '9.1.5'), { valid: true, patchCount: 5 });
    });
    it('rejects a gap above the default limit of 10 with a reason', () => {
      const r = v.validatePatchCount('9.1.0', '9.3.0');
      assert.equal(r.valid, false);
      assert.match(r.reason, /Too many patches/);
    });
    it('honours a custom limit', () => {
      assert.equal(v.validatePatchCount('9.1.0', '9.3.0', 100).valid, true);
    });
    it('B7: a downgrade is not counted as a positive upgrade distance',
      { todo: 'B7 open: Math.abs makes 9.1.0 -> 9.0.0 count as 10' }, () => {
        assert.ok(v.countPatchesBetween('9.1.0', '9.0.0') <= 0);
      });
  });
});
