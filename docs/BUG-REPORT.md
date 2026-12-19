# Bug verification report - Maximo Developer Configuration Tools 0.0.1-beta.6

## Scope and honesty statement

- This repo is the **distribution/docs hub**. It contains no extension source.
- The `.vsix` under test is the official release `maximo-developer-configuration-tools-0.0.1-beta.6.vsix`
  (SHA-256 `cdd27ba9f2cac7e5c6cc0e7f3dec528014e7e02eec4ad76fb462716e62155f52`). It was **not built by this work**.
- Only the compiled `out/*.js` shipped in the package could be inspected (no TypeScript source, no `__tests__`).
- Deliverables: `.gitignore`, this report, and the test suite in `tests/` (see "Test suite" below).
- Tests are black-box tests of the compiled `.vsix` output. The extension's TypeScript source was not available.
- Method: findings in `_input/` were traced to causes; the compiled modules were exercised with a Node probe.
  Items marked *Probe* were reproduced; items marked *Static* were found by reading code only.

## Verdict

**The code is NOT bugless.** 3 actionable findings from `_input/` (E1-E3) are environment problems worked
around only in the user's local scripts (not in this repo), and 24 code-level issues (B1-B24) remain open in
the shipped extension and helper scripts. Each is pinned by a test tagged `todo` (Python: `expectedFailure`),
so the suite stays green while the bug is open and flags it once it is fixed.
Nothing was patched in the extension (no source available).

## A. Findings from `_input/` (environment / setup)

| ID | Symptom | Root cause | Component | Severity | Status |
|----|---------|-----------|-----------|----------|--------|
| E1 | `ENOTFOUND registry.npmjs.org`, `unable to get local issuer certificate` | Corporate proxy / no `yarn.lock` / offline mirror missing | Workspace setup (`setup-env.ps1`, `.yarnrc`) | Medium | Worked around in user's sample workspace; **not fixed in this repo** |
| E2 | `Cannot find module ...maxdev-cli/bin/run`, `vite/bin/vite.js` | Unpatched `package.json`, failed postinstall (`npx shx`) | `configure.cjs` | Medium | Worked around locally; **repo docs do not describe it** |
| E3 | `require is not defined` (yargs, Node >= 22); absolute Windows paths in `.yarnrc`; self-signed cert ignored by vite http-proxy on Node 26; port 3000 firewall | Tooling/runtime incompatibilities | Sample workspace tooling | Medium | Worked around in `setup-env.ps1`; **not fixed here** |
| E4 | `npm warn Unknown env config "0".."90"` | Harmless env noise | npm | Info | No fix needed |

## B. Code-level findings (shipped `out/*.js`)

| ID | Location | Description | Repro | Severity | Status |
|----|----------|-------------|-------|----------|--------|
| B1 | `diff-tools/AWArtifactUtility.js:130-138` `handleSpecialChars` | Escaping is a **no-op**: calls `replaceSpecialCharsForXML(s,'&','&')`, `('<','<')` etc. (raw bytes confirmed). `&`, `<`, `"` are never escaped, so `AWArtifactApply.js:304` writes malformed XML attributes. | *Probe*: `handleSpecialChars('a&b<c')` returns `a&b<c` | **High** | Open |
| B2 | `utils/httpsRequest.js:86`, `auth/OAuthFlowHandler.js:415,610`, `auth/OIDCRegistrationService.js:274` | `rejectUnauthorized:false` hard-coded; TLS validation always off, not gated by `allowInsecureSSL`. MITM exposure of tokens. | Static | **High** (security) | Open |
| B3 | `utils/urlValidation.js` `validateMasUrl` | `ftp://h.com` is accepted and rewritten to `http://ftp//h.com` | *Probe* | Medium | Open |
| B4 | same | Legit path `/a/b/a` collapsed to `/a/b` (duplicate-segment removal too aggressive) | *Probe* | Medium | Open |
| B5 | same | `/maximo` suffix stripping is case-sensitive (`/Maximo` kept); `[::1]` gets no localhost warning | *Probe* | Low | Open |
| B6 | `utils/versionUtils.js` `parseVersion` | `v9.1` parses as major 0; `-beta` suffix ignored | *Probe* | Low | Open |
| B7 | same `countPatchesBetween` | `Math.abs` makes a downgrade look like an upgrade; 100/10/1 weights arbitrary | *Probe* | Low | Open |
| B8 | `auth/tokenExpiry.js` `getExpiryDescription` | `undefined` yields "Expires in NaN seconds" | *Probe* | Low | Open |
| B9 | same `isTokenExpiring` | `NaN` expiry returns false, so a corrupt token is treated as valid | *Probe* | Medium | Open |
| B10 | `BackupService.restoreFromBackup` | Deletes app directory files **before** verifying the backup is readable; data-loss window | Static | **High** | Open |
| B11 | `checksumUtils.calculateDirectoryChecksums` | Swallows per-file errors; silently skips dotfiles, so checksums can mask changes | Static | Medium | Open |
| B12 | `SessionManager.getSession` | Returns null on any error, hiding corruption | Static | Low | Open |
| B13 | `ErrorDocumentationService` | Any message containing "session" or "401" is classified as an auth error | Static | Low | Open |
| B14 | `HealthCheckRegistry` | Singleton keeps state across tests/reloads | Static | Low | Open |
| B15 | `package.json` | `maximoDevTools.viewChanges`, `switchConnection`, `clearChanges` are registered but not contributed, so invisible in the Command Palette | Probe (19/19 contributed commands registered; 3 extra) | Low | Open |
| B16 | `package.json` | Placeholder repository/homepage/bugs URLs (`your-org/...`) | Static | Low | Open |
| B17 | `docs/scripts/install.sh` | No checksum check of the downloaded `.vsix`; `read -r -p` breaks under `curl \| bash` when two editors are found; JSON parsed with grep/sed. Syntax OK (`bash -n`, `--help`). | Static | Medium | Open |
| B18 | `utils/urlValidation.js:53` `validateMasUrl` | `null`/`undefined` input throws a raw `TypeError` (`null.trim()`) instead of returning `{isValid:false}` | *Probe* | Low | Open |
| B19 | `diff-tools/AWArtifactUtility.js:330` `fixXml` | Pushes a literal `<` for a `<` found inside an attribute value (entity lost), so attribute values stay unescaped (same family as B1) | *Probe* (char codes verified) | Medium | Open |
| B20 | `services/FileProtectionGuard.js` `isInIbmConfig` | Prefix match: `/p/ibm-config-backup/x` is treated as inside `/p/ibm-config` | *Probe* | Low | Open |
| B21 | `package.json` | Template command `maximoDevTools.helloWorld` ("Hello World") ships in the release | Static | Low | Open |
| B22 | `.vsix` `out/` | Test scaffolding (`out/__mocks__/`, `out/test/`) ships in the package | Static | Low | Open |
| B23 | `services/errorDocs/errorDocumentation.js` | `NOT_FOUND_ERROR.docUrl` is an empty string, so the "open docs" action has no target | *Probe* | Low | Open |
| B24 | `_obsolete-stub/package_vsix.py` | Manifest built with an f-string, no XML escaping: `&` or `<` in `description` yields a malformed manifest | Test (`expectedFailure`) | Low (obsolete stub) | Open |

## C. Repo hygiene

| ID | Issue | Status |
|----|-------|--------|
| H1 | `.gitignore` created (underscore-prefixed files and folders, secrets, binaries; `*.vsix` intentionally kept). `ensure_gitignore.sh --check` passes. | **Fixed** |
| H2 | `_obsolete-stub/*` and `.bob/mcp.json` are tracked and also ignored, so ignore rules do not untrack them. Needs `git rm -r --cached _obsolete-stub .bob/mcp.json`. | Open (not run) |
| H3 | README has no License section (project rule). | Open |
| H4 | Test suite added in `tests/`; `test-gate` exits 0. | **Fixed** |
| H5 | Stub command IDs (`maximo.*`) differ from the real extension (`maximoDevTools.*`). | Open (stub is obsolete) |

## Recommended next steps

1. Fix B1, B2, B10 upstream in the extension source (highest risk).
2. Write the unit test suite (Node `node:test`) covering the modules above; each B-item becomes a regression test.
3. Run `git rm -r --cached _obsolete-stub .bob/mcp.json`; add the README License section.

## Test suite

Run: `bash tests/run_tests.sh` (also picked up by the `test-gate` skill).

| File | Covers |
|------|--------|
| `tests/unit/versionUtils.test.js` | version parsing/comparison/revision/patch counting |
| `tests/unit/urlValidation.test.js` | MAS URL validation, build/parse, equivalence |
| `tests/unit/tokenExpiry_pkce.test.js` | token expiry rules, PKCE (RFC 7636 vector) |
| `tests/unit/auth.test.js` | `SessionManager`, `ConnectionMetadataStore`, and their integration |
| `tests/unit/filesystem.test.js` | checksums, app id helpers, `BackupService`, migration config |
| `tests/unit/http_errors_health.test.js` | HTTP client (local server), error classification, health checks registry + runner |
| `tests/unit/diffTools_guard.test.js` | `AWArtifactUtility`, `PropertyChange`, `FileProtectionGuard` |
| `tests/unit/vsix_package.test.js` | `.vsix` structure, SHA-256 pin, manifest/command consistency, runtime load |
| `tests/unit/install_script.test.js` | `docs/scripts/install.sh` syntax, CLI contract, hygiene |
| `tests/test_extract_vsix.py`, `tests/test_package_vsix.py` | the Python helper scripts |

`tests/extract_vsix.py` unpacks the runtime parts of the `.vsix` into `tests/_vsix/` (git-ignored by the `_*/` rule).

Result at time of writing: Node 191 tests (167 pass, 24 todo = open bugs, 0 fail); Python 13 tests (12 pass, 1 expected failure).

### Not covered
- `views/*`, `commands/*`, `api/*`, `OAuthFlowHandler`, `MigrationService`, `UpdateChecker`, `WorkspaceManager`, `DuplicateAppUpgradeService`: they need a real VS Code host or deep `vscode` mocks and are not unit-tested here.
- The TLS-bypass findings (B2) are asserted statically (source scan), not through a live handshake.
