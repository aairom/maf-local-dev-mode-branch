# Dependency audit: Maximo Developer Configuration Tools 0.0.1-beta.6

Audit date: 2026-12-19
Artifact: `maximo-developer-configuration-tools-0.0.1-beta.6.vsix`
SHA-256: `cdd27ba9f2cac7e5c6cc0e7f3dec528014e7e02eec4ad76fb462716e62155f52`
(matches the digest GitHub publishes for the `v0.0.1-beta.6` release asset; `unzip -t` reports no errors)

Method: the archive was read directly (`zipfile`), `extension/package.json` and the shipped code in
`extension/out/` and `extension/external-tools/` were inspected, and every declared dependency was
looked up on `https://registry.npmjs.org`. The extension was **not** installed or executed; runtime
statements below come from reading the code.

## 1. Verdict

**The `.vsix` can be installed and activated as-is.** Nothing is resolved from npm at install time,
and all runtime dependencies are bundled.

It cannot be claimed to work fully in every environment. Several features call external tools or
packages that are not on the public registry or not in the archive (section 5). They fail only when
the user triggers those features. I did not test any feature.

## 2. Dependency inventory and registry status

Status is from registry.npmjs.org. "Bundled" means the package is inside the `.vsix` under
`extension/node_modules/`.

### 2.1 `dependencies` (9, all runtime)

| Package | Declared | Bundled version | Registry | Deprecated |
|---|---|---|---|---|
| `@babel/core` | ^7.29.7 | 7.29.7 | exists | no |
| `@babel/plugin-syntax-jsx` | ^7.29.7 | 7.29.7 | exists | no |
| `@babel/traverse` | ^7.29.7 | 7.29.8 | exists | no |
| `@types/xml2js` | ^0.4.14 | 0.4.14 | exists | no |
| `@vscode/codicons` | ^0.0.45 | 0.0.45 | exists | no |
| `lit` | ^3.3.3 | 3.3.3 | exists | no |
| `tar` | ^7.5.22 | 7.5.22 | exists | no |
| `unzipper` | ^0.12.5 | 0.12.5 | exists | no |
| `xml-js` | ^1.6.11 | 1.6.11 | exists | no |

### 2.2 `devDependencies` (26, build/test only, not bundled)

| Package | Declared | Registry | Deprecated |
|---|---|---|---|
| `@maximo/bob-tools` | 1.0.0 | **404, not found** | - |
| `@maximo/graphite-mcp-server` | ^1.1.5 | **404, not found** | - |
| `@types/tar` | ^6.1.13 | exists | **yes** (stub; `tar` ships its own types) |
| `@types/xml-js` | ^0.9.0 | exists | **yes** (stub; `xml-js` ships its own types) |
| `@types/babel__core` | ^7.20.5 | exists | no |
| `@types/babel__traverse` | ^7.20.5 | exists | no |
| `@types/chai` | ^5.2.3 | exists | no |
| `@types/mocha` | ^10.0.10 | exists | no |
| `@types/node` | 16.x | exists | no |
| `@types/unzipper` | ^0.10.11 | exists | no |
| `@types/vscode` | ^1.74.0 | exists | no |
| `@typescript-eslint/eslint-plugin` | ^5.45.0 | exists | no |
| `@typescript-eslint/parser` | ^5.45.0 | exists | no |
| `@vitest/browser` | 3.2.7 | exists | no |
| `@vitest/coverage-istanbul` | 3.2.7 | exists | no |
| `@vscode/test-electron` | ^2.2.0 | exists | no |
| `chai` | ^6.2.2 | exists | no |
| `esbuild` | ^0.28.1 | exists | no |
| `eslint` | ^8.28.0 | exists | no |
| `glob` | ^8.1.0 | exists | no |
| `mocha` | ^10.1.0 | exists | no |
| `playwright` | 1.50.1 | exists | no |
| `source-map-support` | ^0.5.21 | exists | no |
| `typescript` | ^4.9.5 | exists | no |
| `vite` | 5.4.21 | exists | no |
| `vitest` | 3.2.7 | exists | no |

`optionalDependencies`, `peerDependencies`, `bundledDependencies`, `extensionDependencies` and
`extensionPack` are not declared.

## 3. Bundled versus external

| Item | Status |
|---|---|
| The 9 runtime `dependencies` | **Bundled.** All present in `extension/node_modules/`. |
| Their transitive dependencies | **Bundled.** The closure is 76 packages, none missing. No bundled package carries a `deprecated` flag in its own `package.json`. |
| `@maximo/graphite-mcp-server` | **Build-time only; its output is bundled** at `extension/external-tools/graphite-mcp-server/` (version 1.3.0 in that folder). |
| `@maximo/bob-tools` | **Build-time only; its output is bundled** as `extension/external-tools/bob/bobtools.mjs`. |
| All other `devDependencies` | **Not bundled and not needed at runtime.** |
| `maxdev-cli`, `@maximo/maxdev-cli`, `yarn`, `npm` | **External.** Not in the archive. See section 5. |

Result: installing the extension triggers no `npm install`, and the extension loads its libraries from its own folder.

## 4. Non-existent packages

| Name | Registry | Referenced as |
|---|---|---|
| `@maximo/bob-tools` | 404 | devDependency |
| `@maximo/graphite-mcp-server` | 404 | devDependency |
| `@maximo/maxdev-cli` | 404 | runtime `npx` argument (call site 5.1) |
| `maxdev-cli` (unscoped) | 404 | runtime `npx` argument (call sites 5.2) |

The two devDependencies have no runtime impact. The two `maxdev-cli` names are runtime references.

## 5. Package-manager and process calls in the shipped code

All paths are inside the `.vsix` under `extension/`.

| # | Location | Command | Public-npm dependency | Failure behavior |
|---|---|---|---|---|
| 5.1 | `out/api/AbstractApiClient.js:937-942` | `npx -y @maximo/maxdev-cli@latest gen-xsd -o <ws>/.vscode/` | **`@maximo/maxdev-cli`, 404** | Non-fatal: the code logs the error and resolves. XSD generation is lost. |
| 5.2 | `out/api/MASApiClient.js:798`, `out/api/DevApiClient.js:809` | `npx --no-install maxdev-cli package-app -a <app> -v <ver>` | **`maxdev-cli`, 404.** `--no-install` means it never downloads it; it must already be in the app project's `node_modules`. | The packaging step reports a failure result. |
| 5.3 | `out/services/MigrationService.js:1250,1267` | `npm install`, `npm run build` (in the app folder) | Uses the app project's own dependencies, which I could not see | Returns an error result. |
| 5.4 | `out/api/AbstractApiClient.js:1066-1068`; `out/api/MASApiClient.js:725-749`; `out/api/DevApiClient.js:731-755`; `out/commands/startPreviewServer.js:220,307`; `out/views/ApplicationsPanel.js:834` | `yarn install`, `yarn build`, `yarn clean`, `yarn build:production`, `yarn start` | Needs `yarn` on PATH, which is not part of the extension; the app's packages come from the project's `offline-mirror` folder | Fails if `yarn` is missing or the mirror is absent. |
| 5.5 | `out/api/AbstractApiClient.js:1002` | `node configure.cjs` (workspace root) | none | Throws if `configure.cjs` is absent. |
| 5.6 | `external-tools/graphite-mcp-server-wrapper.cjs:109` | `node <bundled dist/bin.cjs> --stdio` | none; uses the bundled server | n/a |

The Health Check's `offlineMirrorCheck` states that the workspace's `offline-mirror` folder holds the
npm packages needed to work offline, and that yarn commands fail without it. This indicates the
application projects get their packages from that mirror, not from npmjs.org. I did not inspect any
mirror.

## 6. Blockers and warnings

- **Blockers to install:** none.
- **Warning 1:** XSD generation (5.1) will not work where `@maximo/maxdev-cli` is not resolvable, for example against public npm only.
- **Warning 2:** Application packaging (5.2) requires `maxdev-cli` to already be in the application project. It is not on public npm.
- **Warning 3:** Build, preview and setup features (5.4) require `yarn` and, per the Health Check, the `offline-mirror` folder.
- **Warning 4:** Migration (5.3) requires a working `npm install` in the application project.
- **Warning 5 (environment):** `engines` requires VS Code 1.74+ and Node.js 20+.
- The two deprecated `@types/*` devDependencies are cosmetic and do not affect the shipped extension.
- I could not determine whether IBM's internal registry hosts the `@maximo` scope or `maxdev-cli`. That is inferred from the 404s and from the project documentation, not verified.

## 7. Workspace `.vsix` housekeeping (state as of 2026-12-19)

| File | Disposition | Reason |
|---|---|---|
| `maximo-developer-configuration-tools-0.0.1-beta.6.vsix` (repository root) | **Kept: canonical** | Unmodified official release; SHA-256 `cdd27ba9f2cac7e5c6cc0e7f3dec528014e7e02eec4ad76fb462716e62155f52` matches the GitHub-published digest. |
| `maximo-developer-configuration-tools-0.0.1-beta.6-repackaged.vsix` | **Removed** | Derived copy (SHA-256 `ca998120bfbe688009daf34afb6f1f2222190bde433587385517b537a9d73e86`). It differed from the release only in `extension/package.json`, where the deprecated `@types/tar` and `@types/xml-js` devDependencies were removed. No runtime effect, unsigned, and could be mistaken for an official build. |
| `_obsolete-stub/maf-local-dev-mode-1.0.0.vsix` | **Removed** | Hand-written placeholder (5 stub commands, 7 files), not derived from the real extension. Different name, version and publisher from the real extension. |

Exactly one `.vsix` remains in the workspace.

### Documentation corrected to match

The earlier docs referred to the stub's identity (`maf-local-dev-mode.vsix`, version `1.0.0`, publisher `ibm-mas`) and to
`bob --install-extension`. These were updated to the real release name and to `bobide --install-extension`
(the CLI name used by `docs/scripts/install.sh`):

- `README.md` and `docs/USER-GUIDE.md`: manual install commands.
- `VSIX-BUILD-REPORT.md`: target artifact, verified manifest, install commands.
- `BUILD-VSIX-AGENT-PROMPT.md`: expected `name`, `publisher`, `version`, `engines`, output filename and install commands.
  That template had told builders to expect `maf-local-dev-mode` / `ibm-mas`, which is how the stub came about.

### Not changed

- `_obsolete-stub/` still holds the stub's build scripts and source (`build-vsix.js`, `package_vsix.py`, `extension-src/`).
  They contain no `.vsix` and were left in place because the task covered `.vsix` files only.
- The removed `.vsix` files still exist in the git history, which was not rewritten.
- `docs/` is published as the GitHub Pages site, so this file will be served publicly if the branch is pushed.
