'use strict';
/** Tests for docs/scripts/install.sh (syntax, CLI contract, static hygiene). No network access. */
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const SCRIPT = path.join(__dirname, '..', '..', 'docs', 'scripts', 'install.sh');
const src = fs.readFileSync(SCRIPT, 'utf8');
const run = (args = []) => spawnSync('bash', [SCRIPT, ...args], { encoding: 'utf8', timeout: 10000, env: { ...process.env, PATH: '/usr/bin:/bin' } });

describe('install.sh', () => {
  it('has a bash shebang', () => assert.match(src, /^#!\/bin\/bash/));
  it('passes `bash -n` syntax check', () => {
    const r = spawnSync('bash', ['-n', SCRIPT], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
  });
  it('--help prints usage and exits 0', () => {
    const r = run(['--help']);
    assert.equal(r.status, 0);
    assert.match(r.stdout, /Usage:/);
    assert.match(r.stdout, /bob/);
    assert.match(r.stdout, /vscode/);
  });
  it('-h and help also show usage (if supported)', () => {
    const r = run(['-h']);
    assert.ok(r.status === 0 || /Usage|Unknown/i.test(r.stdout + r.stderr));
  });
  it('fails with a non-zero status when no supported editor CLI is available', () => {
    const r = run(['vscode']);
    assert.notEqual(r.status, 0);
    assert.match(r.stdout + r.stderr, /not found|not installed|Unknown|failed/i);
  });
  it('rejects an unknown editor argument', () => {
    const r = run(['emacs']);
    assert.notEqual(r.status, 0);
  });
  it('uses `set -e` and targets the expected repository', () => {
    assert.match(src, /^set -e/m);
    assert.match(src, /REPO_OWNER="ibm-mas"/);
    assert.match(src, /REPO_NAME="maf-local-dev-mode"/);
  });
  it('contains no hard-coded credentials', () => {
    assert.doesNotMatch(src, /(api[_-]?key|token|password)\s*=\s*["'][^"']{8,}/i);
  });
  it('B17: verifies a checksum of the downloaded .vsix', { todo: 'B17 open: no sha256 verification' }, () => {
    assert.match(src, /sha256|shasum/i);
  });
  it('B17: does not read interactive input from stdin (breaks `curl | bash`)',
    { todo: 'B17 open: read -r -p without /dev/tty' }, () => {
      const reads = src.split('\n').filter((l) => /\bread\b.*-p/.test(l));
      for (const l of reads) { assert.match(l, /\/dev\/tty/); }
    });
});

describe('repo scripts', () => {
  it('scripts/github-push.sh passes `bash -n`', () => {
    const f = path.join(__dirname, '..', '..', 'scripts', 'github-push.sh');
    assert.equal(spawnSync('bash', ['-n', f], { encoding: 'utf8' }).status, 0);
  });
  it('scripts are executable', () => {
    const f = path.join(__dirname, '..', '..', 'scripts', 'github-push.sh');
    assert.ok(fs.statSync(f).mode & 0o111, 'github-push.sh is not executable');
  });
});
