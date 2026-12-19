'use strict';
/**
 * Test helper: loads compiled modules from the extracted .vsix (tests/_vsix/extension/out).
 *
 * - Registers the `vscode` mock that ships inside the .vsix (out/test/register-vscode-mock.js).
 * - Silences console output from the modules under test (they log heavily).
 * - Provides tmp-dir and fake ExtensionContext helpers.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const EXT_ROOT = path.join(__dirname, '..', '_vsix', 'extension');
const OUT = path.join(EXT_ROOT, 'out');

if (!fs.existsSync(OUT)) {
  throw new Error('tests/_vsix is missing - run `python3 tests/extract_vsix.py` (tests/run_tests.sh does it).');
}

// xml-js is the only runtime dependency the diff tools need; make it resolvable.
process.env.NODE_PATH = [path.join(EXT_ROOT, 'node_modules'), process.env.NODE_PATH || ''].join(path.delimiter);
require('module').Module._initPaths();

require(path.join(OUT, 'test', 'register-vscode-mock.js'));

if (!process.env.TEST_VERBOSE) {
  for (const m of ['log', 'info', 'warn', 'error', 'debug']) {
    console[m] = () => {};
  }
}

/** Require a compiled module, e.g. load('utils/versionUtils'). */
const load = (rel) => require(path.join(OUT, rel));

/** Create a temp directory; returns { dir, cleanup }. */
function tmpDir(prefix = 'maf-test-') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  return { dir, cleanup: () => fs.rmSync(dir, { recursive: true, force: true }) };
}

/** Write files (relative path -> content) below dir. */
function writeTree(dir, files) {
  for (const [rel, content] of Object.entries(files)) {
    const p = path.join(dir, rel);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, content);
  }
}

/** In-memory fake of vscode.SecretStorage. */
function fakeSecrets(failOn = null) {
  const map = new Map();
  return {
    map,
    async get(k) { return map.get(k); },
    async store(k, v) {
      if (failOn && failOn(k)) { throw new Error('secret store failure'); }
      map.set(k, v);
    },
    async delete(k) { map.delete(k); }
  };
}

/** In-memory fake of vscode.Memento (globalState). */
function fakeMemento() {
  const map = new Map();
  return {
    map,
    get(k, d) { return map.has(k) ? map.get(k) : d; },
    async update(k, v) { if (v === undefined) { map.delete(k); } else { map.set(k, v); } },
    keys() { return [...map.keys()]; }
  };
}

const fakeContext = () => ({ secrets: fakeSecrets(), globalState: fakeMemento() });

module.exports = { EXT_ROOT, OUT, load, tmpDir, writeTree, fakeSecrets, fakeMemento, fakeContext };
