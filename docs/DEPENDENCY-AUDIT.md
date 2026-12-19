# npm dependency audit: Maximo Developer Configuration Tools 0.0.1-beta.6

Audit date: 2026-12-19. Source artifact: official release asset
`maximo-developer-configuration-tools-0.0.1-beta.6.vsix`
(SHA-256 `cdd27ba9f2cac7e5c6cc0e7f3dec528014e7e02eec4ad76fb462716e62155f52`).

## Findings

The extension manifest (`extension/package.json`) lists 9 `dependencies` and 26 `devDependencies`.
Each was looked up on https://registry.npmjs.org.

### Runtime `dependencies` (9): all exist and are not deprecated

`@babel/core`, `@babel/plugin-syntax-jsx`, `@babel/traverse`, `@types/xml2js`, `@vscode/codicons`,
`lit`, `tar`, `unzipper`, `xml-js`. All of them are also bundled in the package's `node_modules/`.

### `devDependencies` (26): 3 problems

| Package | Result | Impact on the installed extension |
|---|---|---|
| `@maximo/bob-tools` `1.0.0` | **404, not on public npm** (IBM-internal) | None. Build-time only. Its output `external-tools/bob/bobtools.mjs` is already inside the `.vsix`. |
| `@maximo/graphite-mcp-server` `^1.1.5` | **404, not on public npm** (IBM-internal) | None. Build-time only. Its `dist/` is already bundled in `external-tools/graphite-mcp-server/`. |
| `@types/tar` `^6.1.13` | Deprecated stub ("tar provides its own type definitions") | None. Build-time only. The bundled `tar` ships its own `.d.ts`. |
| `@types/xml-js` `^0.9.0` | Deprecated stub (`xml-js` ships its own types) | None. Build-time only. The bundled `xml-js` has `types/index.d.ts`. |

### Runtime reference outside `package.json`

`out/api/AbstractApiClient.js` (line 939) runs `npx -y @maximo/maxdev-cli@latest gen-xsd`.
**`@maximo/maxdev-cli` also returns 404 on public npm.** The call is non-fatal in the code
(failure is logged and the flow continues), so XSD generation only works on machines whose npm
is configured with the IBM-internal registry that hosts the `@maximo` scope.

## Changes made

Only one file inside the archive changed: `extension/package.json`.

| Change | Reason |
|---|---|
| Removed `devDependencies["@types/tar"]` | Deprecated stub; `tar` provides its own types. |
| Removed `devDependencies["@types/xml-js"]` | Deprecated stub; `xml-js` provides its own types. |

The other 2,849 entries are byte-identical to the official release.

## Changes NOT made, and why

- **`@maximo/bob-tools`, `@maximo/graphite-mcp-server`, `@maximo/maxdev-cli`**: no public npm package
  with the same functionality exists. Any "replacement" name would be a guess, and substituting an
  unrelated package under the `@maximo` scope would risk a dependency-confusion style supply-chain
  problem. They are left untouched. They are build-time only (the first two) or an optional,
  non-fatal runtime call (the third), so the installed extension is unaffected.
- **Version bumps** (for example `tar` 8, `@babel/*` 8, `typescript` 7, `eslint` 10): these are not
  broken references, and the compiled code in `out/` is already built against the pinned versions.
  Changing them in the manifest would not change the shipped code.

## Deliverable

| File | SHA-256 |
|---|---|
| `maximo-developer-configuration-tools-0.0.1-beta.6-repackaged.vsix` | `ca998120bfbe688009daf34afb6f1f2222190bde433587385517b537a9d73e86` |

Verification: `unzip -tq` reports "No errors detected in compressed data"; entry names and count (2,850) match
the original; only `extension/package.json` differs.

This `.vsix` is an unsigned repackage of the IBM release and is not an official IBM build. The
unmodified release remains in the workspace root as
`maximo-developer-configuration-tools-0.0.1-beta.6.vsix`.
A real rebuild (`npm ci`, `vsce package`) needs the extension source and the internal `@maximo`
registry, neither of which is in `ibm-mas/maf-local-dev-mode`.
