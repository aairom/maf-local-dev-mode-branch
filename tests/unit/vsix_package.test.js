'use strict';
/**
 * .vsix package tests: structure, manifest consistency, command registration and hygiene.
 * Reads the .vsix directly in Python-free fashion by using the extracted tree plus `zipinfo`-style
 * checks done via the extractor's listing (tests/_vsix) and a raw ZIP central-directory parse.
 */
const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { EXT_ROOT, OUT, load } = require('../helpers/load');

const ROOT = path.join(__dirname, '..', '..');
const vsixPath = fs.readdirSync(ROOT).filter((f) => f.endsWith('.vsix')).map((f) => path.join(ROOT, f))[0];
const pkg = JSON.parse(fs.readFileSync(path.join(EXT_ROOT, 'package.json'), 'utf8'));

/** Minimal ZIP central-directory reader (no dependency): returns the list of entry names. */
function zipEntries(file) {
  const buf = fs.readFileSync(file);
  let eocd = buf.length - 22;
  while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) { eocd--; }
  assert.ok(eocd >= 0, 'end of central directory not found');
  const count = buf.readUInt16LE(eocd + 10);
  let off = buf.readUInt32LE(eocd + 16);
  const names = [];
  for (let i = 0; i < count; i++) {
    assert.equal(buf.readUInt32LE(off), 0x02014b50, 'bad central directory signature');
    const nameLen = buf.readUInt16LE(off + 28), extraLen = buf.readUInt16LE(off + 30), cmtLen = buf.readUInt16LE(off + 32);
    names.push(buf.toString('utf8', off + 46, off + 46 + nameLen));
    off += 46 + nameLen + extraLen + cmtLen;
  }
  return names;
}

describe('.vsix package', () => {
  let names;
  before(() => { names = zipEntries(vsixPath); });

  it('exists in the repo root and is a valid ZIP', () => {
    assert.ok(vsixPath, 'no .vsix in repo root');
    assert.ok(names.length > 100);
  });
  it('is the pinned release (SHA-256)', () => {
    const sha = crypto.createHash('sha256').update(fs.readFileSync(vsixPath)).digest('hex');
    assert.equal(sha, 'cdd27ba9f2cac7e5c6cc0e7f3dec528014e7e02eec4ad76fb462716e62155f52');
  });
  it('contains the OPC/VSIX envelope files', () => {
    assert.ok(names.includes('extension.vsixmanifest'));
    assert.ok(names.includes('[Content_Types].xml'));
    assert.ok(names.includes('extension/package.json'));
  });
  it('ships the declared main entry point and icon', () => {
    assert.ok(names.includes('extension/' + pkg.main.replace('./', '')), 'main missing');
    assert.ok(names.includes('extension/' + pkg.icon), 'icon missing');
  });
  it('ships license, readme and changelog', () => {
    for (const f of ['LICENSE.txt', 'readme.md', 'changelog.md']) { assert.ok(names.includes('extension/' + f), f); }
  });
  it('ships compiled output only (no TypeScript sources, no __tests__)', () => {
    assert.equal(names.filter((n) => /^extension\/out\/.*\.ts$/.test(n) && !n.endsWith('.d.ts')).length, 0);
    assert.equal(names.filter((n) => /__tests__/.test(n)).length, 0);
  });
  it('contains no secrets or env files', () => {
    const bad = names.filter((n) => /(^|\/)\.env(\.|$)|\.pem$|\.key$|id_rsa|\.npmrc$/.test(n) && !n.includes('node_modules'));
    assert.deepEqual(bad, []);
  });
  it('has no duplicate entries', () => assert.equal(new Set(names).size, names.length));
  it('has no path traversal or absolute paths (zip-slip)', () => {
    assert.deepEqual(names.filter((n) => n.includes('..') || n.startsWith('/') || /^[A-Za-z]:/.test(n)), []);
  });
  it('B22: does not ship test scaffolding in out/', { todo: 'B22 open: out/__mocks__ and out/test ship in the package' }, () => {
    assert.equal(names.filter((n) => /^extension\/out\/(__mocks__|test)\//.test(n)).length, 0);
  });
});

describe('.vsix manifest (package.json)', () => {
  it('has identity fields and a semver version', () => {
    assert.equal(pkg.name, 'maximo-developer-configuration-tools');
    assert.equal(pkg.publisher, 'maximo-dev-tools');
    assert.match(pkg.version, /^\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$/);
  });
  it('version in the file name matches package.json', () => {
    assert.ok(path.basename(vsixPath).includes(pkg.version));
  });
  it('declares a VS Code engine and activation event', () => {
    assert.match(pkg.engines.vscode, /^\^1\.\d+\.\d+$/);
    assert.ok(pkg.activationEvents.length > 0);
  });
  it('command ids are unique, namespaced and have titles', () => {
    const cmds = pkg.contributes.commands;
    const ids = cmds.map((c) => c.command);
    assert.equal(new Set(ids).size, ids.length);
    for (const c of cmds) {
      assert.match(c.command, /^maximoDevTools\./);
      assert.ok(c.title);
    }
  });
  it('menus only reference contributed commands', () => {
    const ids = new Set(pkg.contributes.commands.map((c) => c.command));
    for (const items of Object.values(pkg.contributes.menus || {})) {
      for (const m of items) { if (m.command) { assert.ok(ids.has(m.command), m.command); } }
    }
  });
  it('B16: repository/homepage/bugs are real URLs, not placeholders',
    { todo: 'B16 open: URLs point to github.com/your-org' }, () => {
      const all = JSON.stringify([pkg.repository, pkg.bugs, pkg.homepage]);
      assert.doesNotMatch(all, /your-org/);
    });
  it('B21: no template "Hello World" command is contributed',
    { todo: 'B21 open: maximoDevTools.helloWorld ships in the package' }, () => {
      assert.ok(!pkg.contributes.commands.some((c) => /hello/i.test(c.command)));
    });
});

describe('.vsix runtime behavior (compiled extension.js with the vscode mock)', () => {
  /** Run activate() against a recording fake of the commands registry. */
  function activateAndCollect() {
    const vscode = require('vscode');
    const registered = new Set();
    const noop = () => ({ dispose() {}, event() {} });
    const proxy = (base) => new Proxy(base, { get: (t, k) => (k in t ? t[k] : noop), });
    vscode.commands = proxy({ registerCommand: (id) => { registered.add(id); return { dispose() {} }; }, executeCommand: async () => {}, getCommands: async () => [] });
    return { vscode, registered };
  }

  it('extension.js exports activate and deactivate', () => {
    // The mock shipped inside the .vsix lacks many vscode APIs (EventEmitter, StatusBarAlignment,
    // ...). Extend it with permissive stubs for this load-only smoke test.
    const vscode = require('vscode');
    class EventEmitter { constructor() { this.event = () => ({ dispose() {} }); } fire() {} dispose() {} }
    const stub = () => new Proxy(function () {}, { get: (_t, k) => (k === 'then' ? undefined : stub()), apply: () => stub(), construct: () => ({}) });
    Object.assign(vscode, { EventEmitter, StatusBarAlignment: { Left: 1, Right: 2 }, ViewColumn: { One: 1 },
      TreeItemCollapsibleState: { None: 0, Collapsed: 1, Expanded: 2 }, ProgressLocation: { Notification: 15 },
      ConfigurationTarget: { Global: 1, Workspace: 2 }, ThemeIcon: class {}, TreeItem: class {}, Disposable: class { dispose() {} },
      commands: stub(), authentication: stub(), env: stub(), extensions: stub(), languages: stub() });
    for (const k of ['window', 'workspace']) { vscode[k] = Object.assign(stub(), vscode[k]); }
    const m = load('extension');
    assert.equal(typeof m.activate, 'function');
    assert.equal(typeof m.deactivate, 'function');
  });
  it('every compiled .js file is syntactically valid', () => {
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
    const { execFileSync } = require('child_process');
    for (const f of walk(OUT).filter((x) => x.endsWith('.js'))) {
      execFileSync(process.execPath, ['--check', f]);
    }
  });
  it('registered commands in compiled code cover every contributed command', () => {
    const src = (function walk(d) { return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]); })(OUT)
      .filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
    for (const c of pkg.contributes.commands) {
      assert.ok(src.includes(c.command), `${c.command} not referenced in compiled code`);
    }
  });
  it('B15: every registered command is contributed in package.json',
    { todo: 'B15 open: viewChanges, switchConnection, clearChanges are registered but not contributed' }, () => {
      const src = fs.readFileSync(path.join(OUT, 'extension.js'), 'utf8');
      const registered = [...src.matchAll(/registerCommand\(\s*['"]([\w.]+)['"]/g)].map((m) => m[1]);
      const contributed = new Set(pkg.contributes.commands.map((c) => c.command));
      assert.deepEqual(registered.filter((c) => !contributed.has(c)), []);
    });
});
