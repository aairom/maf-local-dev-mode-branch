'use strict';
const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { load, tmpDir, writeTree } = require('../helpers/load');
const cs = load('utils/checksumUtils');
const appUtils = load('utils/appUtils');
const { BackupService } = load('services/BackupService');
const { getMigrationConfig, DEFAULT_MIGRATION_CONFIG } = load('config/migrationConfig');

const cleanups = [];
const mk = (files) => { const t = tmpDir(); cleanups.push(t.cleanup); writeTree(t.dir, files); return t.dir; };
afterEach(() => { while (cleanups.length) { cleanups.pop()(); } });

describe('checksumUtils', () => {
  it('calculateFileChecksum returns the SHA-256 hex digest', async () => {
    const d = mk({ 'a.txt': 'abc' });
    assert.equal(await cs.calculateFileChecksum(path.join(d, 'a.txt')),
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
  it('calculateFileChecksum rejects for a missing file', async () => {
    await assert.rejects(cs.calculateFileChecksum('/no/such/file'));
  });
  it('verifyFileChecksum is case-insensitive', async () => {
    const d = mk({ 'a.txt': 'abc' });
    assert.equal(await cs.verifyFileChecksum(path.join(d, 'a.txt'),
      'BA7816BF8F01CFEA414140DE5DAE2223B00361A396177A9CB410FF61F20015AD'), true);
    assert.equal(await cs.verifyFileChecksum(path.join(d, 'a.txt'), 'deadbeef'), false);
  });
  it('calculateDirectoryChecksums recurses and excludes node_modules/build/.git/upgrade', async () => {
    const d = mk({ 'a.txt': '1', 'sub/b.txt': '2', 'node_modules/x.js': '3', 'build/y.js': '4', 'upgrade/z': '5', '.git/c': '6' });
    const m = await cs.calculateDirectoryChecksums(d);
    assert.deepEqual([...m.keys()].sort(), ['a.txt', path.join('sub', 'b.txt')]);
  });
  it('calculateDirectoryChecksums returns an empty map for a missing directory', async () => {
    assert.equal((await cs.calculateDirectoryChecksums('/no/such/dir')).size, 0);
  });
  it('B11: includes dotfiles in the checksum set', { todo: 'B11 open: dotfiles are silently skipped' }, async () => {
    const d = mk({ '.env.local': 'x', 'a.txt': '1' });
    assert.ok((await cs.calculateDirectoryChecksums(d)).has('.env.local'));
  });
  it('compareChecksums classifies added / removed / modified / unchanged', () => {
    const r = cs.compareChecksums(new Map([['a', '1'], ['b', '1'], ['c', '1']]), new Map([['a', '1'], ['b', '2'], ['d', '1']]));
    assert.deepEqual(r, { added: ['d'], removed: ['c'], modified: ['b'], unchanged: ['a'] });
  });
  it('save then load round-trips', async () => {
    const d = mk({});
    const m = new Map([['a', '1'], ['b/c', '2']]);
    const out = path.join(d, 'sums.json');
    await cs.saveChecksumsToFile(m, out);
    assert.deepEqual([...(await cs.loadChecksumsFromFile(out)).entries()], [...m.entries()]);
  });
});

describe('appUtils', () => {
  it('getAppIdFromXml extracts the id (single or double quotes)', () => {
    const d = mk({ 'a.xml': '<app id="MYAPP" x="1"/>', 'b.xml': "<app id='other'/>" });
    assert.equal(appUtils.getAppIdFromXml(path.join(d, 'a.xml')), 'MYAPP');
    assert.equal(appUtils.getAppIdFromXml(path.join(d, 'b.xml')), 'other');
  });
  it('getAppIdFromXml returns null for missing file / no id', () => {
    const d = mk({ 'a.xml': '<app/>' });
    assert.equal(appUtils.getAppIdFromXml(path.join(d, 'nope.xml')), null);
    assert.equal(appUtils.getAppIdFromXml(path.join(d, 'a.xml')), null);
  });
  it('validateAppId compares case-insensitively and fails on missing id', () => {
    const d = mk({ 'a.xml': '<app id="MyApp"/>', 'n.xml': '<x/>' });
    assert.equal(appUtils.validateAppId(path.join(d, 'a.xml'), 'myapp'), true);
    assert.equal(appUtils.validateAppId(path.join(d, 'a.xml'), 'other'), false);
    assert.equal(appUtils.validateAppId(path.join(d, 'n.xml'), 'x'), false);
  });
  it('cleanupDownloadedApp removes a directory; missing path is success', () => {
    const d = mk({ 'x/y.txt': '1' });
    assert.equal(appUtils.cleanupDownloadedApp(path.join(d, 'x')), true);
    assert.equal(fs.existsSync(path.join(d, 'x')), false);
    assert.equal(appUtils.cleanupDownloadedApp(path.join(d, 'gone')), true);
  });
});

describe('BackupService', () => {
  const svc = new BackupService();
  it('createBackup copies files/dirs but skips build, node_modules, upgrade, .git', async () => {
    const d = mk({ 'app.xml': 'X', 'src/a.js': 'A', 'node_modules/n.js': 'N', 'build/b.js': 'B', '.git/h': 'H' });
    const r = await svc.createBackup(d, 'APP');
    assert.equal(r.success, true);
    assert.equal(r.filesBackedUp, 2);
    assert.deepEqual(fs.readdirSync(r.backupPath).sort(), ['app.xml', 'src']);
    assert.equal(svc.backupExists(d, 'APP'), true);
  });
  it('createBackup requires appPath', async () => {
    assert.deepEqual(await svc.createBackup('', 'A'), { success: false, error: 'appPath is required' });
  });
  it('createBackup is idempotent when a backup already exists', async () => {
    const d = mk({ 'app.xml': 'X' });
    await svc.createBackup(d, 'APP');
    assert.equal((await svc.createBackup(d, 'APP')).filesBackedUp, 0);
  });
  it('createBackup reports failure for a nonexistent app path', async () => {
    const r = await svc.createBackup('/no/such/app', 'APP');
    assert.equal(r.success, false);
  });
  it('restoreFromBackup replaces current files and keeps the upgrade dir', async () => {
    const d = mk({ 'app.xml': 'ORIGINAL', 'src/a.js': 'A' });
    const { backupPath } = await svc.createBackup(d, 'APP');
    fs.writeFileSync(path.join(d, 'app.xml'), 'CHANGED');
    fs.writeFileSync(path.join(d, 'extra.txt'), 'new');
    const r = await svc.restoreFromBackup(d, backupPath);
    assert.equal(r.success, true);
    assert.equal(fs.readFileSync(path.join(d, 'app.xml'), 'utf8'), 'ORIGINAL');
    assert.equal(fs.existsSync(path.join(d, 'extra.txt')), false);
    assert.equal(fs.existsSync(path.join(d, 'upgrade')), true);
  });
  it('restoreFromBackup fails and touches nothing when the backup dir is missing', async () => {
    const d = mk({ 'app.xml': 'KEEP' });
    const r = await svc.restoreFromBackup(d, path.join(d, 'nope'));
    assert.equal(r.success, false);
    assert.match(r.error, /Backup directory not found/);
    assert.equal(fs.readFileSync(path.join(d, 'app.xml'), 'utf8'), 'KEEP');
  });
  it('B10: an unreadable (empty/partial) backup must not wipe the app',
    { todo: 'B10 open: files are deleted before the backup contents are verified' }, async () => {
      const d = mk({ 'app.xml': 'KEEP' });
      const emptyBackup = path.join(d, 'upgrade', 'EMPTY');
      fs.mkdirSync(emptyBackup, { recursive: true });
      await svc.restoreFromBackup(d, emptyBackup);
      assert.equal(fs.existsSync(path.join(d, 'app.xml')), true);
    });
});

describe('migrationConfig', () => {
  it('returns the default config with the expected customization files', () => {
    assert.equal(getMigrationConfig(), DEFAULT_MIGRATION_CONFIG);
    assert.deepEqual(getMigrationConfig().upgradeCustomizationFiles, ['AppCustomizations.js', 'lookups.json']);
    assert.equal(getMigrationConfig().deltaFileExtension, 'delta.xml');
  });
});
