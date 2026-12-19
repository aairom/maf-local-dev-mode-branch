# .vsix status report - rebuild assessment

Generated: 2026-12-19. Scope: `maximo-developer-configuration-tools-0.0.1-beta.6.vsix`.

## Verdict

**No rebuild is needed, and none can be done from this repository.**
The artifact is unchanged since its last commit, nothing in the repo feeds it, and the repo contains no extension source or build tooling.
The bugs found (B1-B24 in `BUG-REPORT.md`) do justify a **new upstream release**, but that has to start in the upstream extension repository.

## 1. Artifact status

| Item | Value |
|---|---|
| Location | `maximo-developer-configuration-tools-0.0.1-beta.6.vsix` (repo root) |
| Version / publisher | `0.0.1-beta.6` / `maximo-dev-tools` |
| Modified | 2026-12-19 10:06:25 |
| Last committed | 2026-12-19 10:19:24 +0100 (`3a3af83`) |
| Size | 5,186,777 bytes (about 5.2 MB) |
| SHA-256 | `cdd27ba9f2cac7e5c6cc0e7f3dec528014e7e02eec4ad76fb462716e62155f52` |
| Pin in tests | Same value in `tests/unit/vsix_package.test.js`, so it matches |
| Extracted copy | `tests/_vsix/.sha256` holds the same hash; the folder is git-ignored by `_*/` |
| Related file | `...-repackaged.vsix` was deleted in `3a3af83` |

Contents (inspected): `extension.vsixmanifest`, `[Content_Types].xml`, `extension/package.json`, 63 compiled `out/*.js` files and bundled `node_modules`.
It holds no TypeScript sources and no source maps.
It does include test scaffolding in `out/` (finding B22).

## 2. Test results (re-run in this session)

| Runner | Result |
|---|---|
| `bash tests/run_tests.sh` | exit 0 |
| Node | 191 tests: 167 pass, 24 todo (open bugs), 0 fail |
| Python | 13 tests: `OK (expected failures=1)` |
| `test-gate` skill | `OK: tests pass and every module has a test` |

The 24 todo entries are the open bugs.
They stay green by design, and each one flips to a reported pass when its bug is fixed.

## 3. Changes since the last build

| Check | Finding |
|---|---|
| Commits after 10:06 | Docs only, move of `_obsolete-stub/`, deletion of the repackaged `.vsix`, and `.gitignore` |
| `.vsix` content changes | None; the hash is unchanged |
| Source code changes | None possible; there is no source in the repo |
| Dependency updates | None; no `package.json`, lock file or `node_modules` outside the `.vsix` |
| Bug fixes | None; B1-B24 are all open |
| Untracked files | `tests/` and `docs/BUG-REPORT.md`; both only read the artifact |

## 4. Source code presence

**Absent.**

- Tracked files are docs, `docs/scripts/install.sh`, `scripts/github-push.sh`, the `.vsix`, and the ignored `_obsolete-stub/`.
- A search found no `*.ts`, `tsconfig*.json`, root `package.json`, `.vscodeignore` or lock file outside `_obsolete-stub/`.
- The only `package.json` and `.vscodeignore` found belong to `_obsolete-stub/extension-src/`, a different stub extension.
- That stub uses `maximo.*` command IDs and outputs `maf-local-dev-mode-1.0.0.vsix`, so it is not the source of the shipped extension.
- The `.vsix` itself also contains no source.
- `VSIX-BUILD-REPORT.md` confirms the repo is the distribution/docs hub and that the extension source lives upstream.

## 5. Build capability

| Requirement | Status |
|---|---|
| Node 20+ | Present (v24.21.0) |
| npm / yarn / npx | Present |
| `vsce` | Missing (would need `npx @vscode/vsce`) |
| Extension source | Missing |
| `scripts/fetch-bob-content.js` | Missing (called by `vscode:prepublish`) |
| Build script chain | Known from the manifest: `fetch-bob-content`, `tsc`, copy steps, `bundle:webviews` |

It cannot build here.
The `.vsix` manifest's build scripts need `src/` and `scripts/`, neither of which exists in this repo.

**Documentation issue:** `VSIX-BUILD-REPORT.md` tells the reader to `git clone https://github.com/ibm-mas/maf-local-dev-mode.git` as the source repo, which is this distribution repo. It needs the real upstream URL.
The `.vsix` `package.json` repository URL is also still a placeholder (`your-org`, finding B16), so the upstream URL cannot be derived from the artifact.

## 6. Steps for the next release (in the upstream repository)

1. Fix the high-risk bugs first: B1, B19 (XML escaping), B2 (TLS bypass), B10 (restore data loss).
2. Bump the version, then run `yarn install`, `yarn compile` and `yarn bundle:webviews`.
3. Package with `npx @vscode/vsce package`.
4. Copy the new `.vsix` into this repo and update the version in `docs/`.
5. Update the SHA-256 pin and version in `tests/unit/vsix_package.test.js`.
6. Delete `tests/_vsix`, run `bash tests/run_tests.sh`, and remove `todo` from each test whose bug is fixed.
7. Run `test-gate` (exit 0 required), then commit.

## 7. Housekeeping still open

- `git rm -r --cached _obsolete-stub .bob/mcp.json` (tracked but now ignored).
- Add a License section to `README.md`.
- Correct the clone URL in `VSIX-BUILD-REPORT.md`.
- Commit `tests/` and `docs/BUG-REPORT.md`.
