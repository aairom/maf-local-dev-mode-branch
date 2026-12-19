# Prompt for Coding Agent: Build & Package Visual Studio Code Extension (.vsix) for IBM Maximo Dev Mode

```markdown
You are an expert build and release engineer specializing in Visual Studio Code and IBM Bob IDE extensions. Your task is to build, package, and validate the `.vsix` distributable file for the IBM Maximo Application Framework (MAF) Local Dev Mode extension ("Maximo Developer Configuration Tools"), ensuring it aligns with the latest updates and release distribution standards.

Follow this execution workflow step-by-step:

---

### Step 1: Workspace Inspection & Source Code Discovery
1. Check the current workspace root and subdirectories for the extension's source code, manifest, and build configuration files:
   - `package.json`
   - `tsconfig.json`
   - `vsc-extension-quickstart.md` or `.vscodeignore`
   - Source code directory (e.g., `src/`, `lib/`, or `dist/`)
2. **If source code and `package.json` are NOT present in the active workspace:**
   - Detect that the current repository (`ibm-mas/maf-local-dev-mode`) is the documentation, landing site, and installer distribution repository.
   - Locate and clone the upstream extension source repository (typically `https://github.com/ibm-mas/maf-local-dev-mode` or the internal extension source repository):
     ```bash
     git clone <UPSTREAM_EXTENSION_REPO_URL> ./extension-source
     cd ./extension-source
     ```
   - Proceed with the steps below inside the extension source root.

---

### Step 2: Environment & Dependency Verification
1. Verify required toolchain runtimes are installed:
   ```bash
   node --version    # Requires Node.js v18.x or v20.x LTS
   npm --version
   ```
2. Verify or install `@vscode/vsce` (Visual Studio Code Extension Manager):
   ```bash
   npx @vscode/vsce --version || npm install -g @vscode/vsce
   ```
3. Install project dependencies cleanly and verify integrity:
   ```bash
   npm ci || npm install
   ```

---

### Step 3: Manifest Validation & Metadata Verification
1. Inspect `package.json` and verify the metadata matches the official distribution specification:
   - `name`: `maximo-developer-configuration-tools` (as in the official release; do not invent a different name)
   - `displayName`: `Maximo Developer Configuration Tools`
   - `publisher`: `maximo-dev-tools` (as in the official release)
   - `version`: Verify semver compliance and match the release tag (e.g., `0.0.1-beta.6`)
   - `engines.vscode`: Compatibility specified (the official release uses `^1.74.0`, plus `node >=20.0.0`)
   - `main`: Points to compiled entry point (e.g., `./dist/extension.js` or `./out/extension.js`)
   - `activationEvents`: Configured correctly (e.g., `["onStartupFinished"]` or required command triggers)
   - `repository.url`: `https://github.com/ibm-mas/maf-local-dev-mode`
   - `homepage`: `https://ibm-mas.github.io/maf-local-dev-mode/`
   - `bugs.url`: `https://github.com/ibm-mas/maf-local-dev-mode/issues`
2. Ensure `.vscodeignore` is properly configured to exclude test suites, unminified source maps, temporary files, and `node_modules` not required in production.

---

### Step 4: Compilation, Linting & Typecheck
1. Run typechecking, linting, and compile scripts to produce clean production artifacts:
   ```bash
   npm run check-types || npx tsc --noEmit
   npm run lint || true
   npm run build || npm run compile || npm run vscode:prepublish
   ```
2. Confirm the bundle/transpiled output exists in the target output folder (`./dist/` or `./out/`).

---

### Step 5: Packaging the Extension (.vsix)
1. Execute the packaging command:
   ```bash
   # Package production VSIX
   npx @vscode/vsce package --no-git-tag-version
   ```
   *Note: If warnings regarding missing license, repository fields, or icon size occur, resolve them in `package.json` or pass appropriate flags if running in automated CI.*

---

### Step 6: Artifact Validation & Output Reporting
1. Validate that the `.vsix` file was generated and is not corrupted:
   - Check file existence: `ls -lh maximo-developer-configuration-tools-*.vsix`
   - Inspect internal archive structure:
     ```bash
     npx @vscode/vsce ls
     ```
2. Generate a structured Build & Packaging Summary containing:
   - **Build Status**: `SUCCESS` or `FAILED`
   - **Extension Name & ID**: `${publisher}.${name}` (e.g., `maximo-dev-tools.maximo-developer-configuration-tools`)
   - **Version Packaged**: Value from `package.json`
   - **VSIX File Name**: `maximo-developer-configuration-tools-<version>.vsix`
   - **Absolute File Path**: Full path on filesystem
   - **File Size**: Size in KB / MB
   - **Compilation & Packaging Warnings/Notes**: Any non-fatal notices or dependencies bundled
   - **Local Installation Test Commands**:
     ```bash
     # Install in IBM Bob IDE
     bobide --install-extension maximo-developer-configuration-tools-<version>.vsix
     
     # Install in VSCode
     code --install-extension maximo-developer-configuration-tools-<version>.vsix
     ```

Execute all steps with strict technical precision and output the full audit log and validation metrics.
```
