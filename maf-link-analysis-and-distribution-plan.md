# Analysis and Remediation Plan: Link Verification & Distribution Readiness for IBM Maximo Extension Documentation

## Top-Level Overview
This plan establishes the comprehensive analysis, link verification, code remediation, and distribution guideline documentation for the **IBM Maximo Application Framework (MAF) Local Configuration / Dev Mode Extension** repository (`ibm-mas/maf-local-dev-mode`).

The repository serves as the official distribution and documentation hub for the VSCode / IBM Bob IDE extension (`Maximo Developer Configuration Tools`). The project contains GitHub Pages documentation, automated installation scripts, issue templates, and deployment guides.

---

## Sub-Tasks

### Sub-Task 1: Comprehensive Link & Reference Inventory and Validation
- **Intent**: Extract and categorize every URL, link, and file reference across the entire codebase and documentation (`README.md`, `DEPLOYMENT.md`, `docs/*.html`, `docs/js/*.js`, `docs/scripts/*.sh`, `.github/**`, `.bob/**`). Validate the correctness, reachability, and semantic integrity of each reference (including explicit verification of `https://ibm-mas.github.io/maf-local-dev-mode/index.html` vs root relative references).
- **Expected Outcomes**:
  - Full inventory of all internal, external, script, API, and asset references.
  - Validation table categorizing each link as Valid, Broken/Missing, Outdated/Incomplete, or Inconsistent.
- **Todo List**:
  - [ ] Audit all markdown files (`README.md`, `DEPLOYMENT.md`, issue templates) for external and internal URLs.
  - [ ] Audit all HTML files in `docs/` (`index.html`, `install.html`, `features.html`, `manual.html`) for `href`, `src`, `meta` og/twitter tags, and anchor links.
  - [ ] Audit `docs/scripts/install.sh` for API endpoints, repository references, and help URLs.
  - [ ] Audit `docs/js/main.js` and `.bob/mcp.json` for pathing and URL logic.
  - [ ] Identify root causes for any broken or phantom references (such as `get-credentials.sh`, missing CSS files in checklist, missing favicon/og-image assets).
- **Relevant Context**:
  - `README.md`
  - `DEPLOYMENT.md`
  - `docs/index.html`, `docs/install.html`, `docs/features.html`, `docs/manual.html`
  - `docs/scripts/install.sh`
- **Status**: `[ ] pending`

---

### Sub-Task 2: Code & Documentation Remediation
- **Intent**: Fix all broken references, obsolete file checklists, missing assets, and unconfigured placeholders across the codebase so the repository and documentation are 100% accurate and functional.
- **Expected Outcomes**:
  - `DEPLOYMENT.md` updated to accurately reflect the actual project structure (Tailwind CDN-based styling, actual scripts present).
  - Missing asset references (like `images/og-image.png` and `images/favicon.svg`) resolved or provided with proper fallbacks.
  - Inconsistencies between `index.html` links and relative links normalized where appropriate.
  - Proper attribution and issue template assignees/links verified.
- **Todo List**:
  - [ ] Update `DEPLOYMENT.md` to remove/correct references to non-existent files (`docs/css/main.css`, `docs/css/responsive.css`, `docs/scripts/get-credentials.sh`).
  - [ ] Add SVG favicon asset or fix icon/og-image pathing in `docs/index.html` to prevent 404 asset requests.
  - [ ] Ensure all relative and canonical URLs across `docs/*.html` are consistent and functional.
- **Relevant Context**:
  - `DEPLOYMENT.md`
  - `docs/index.html`
- **Status**: `[ ] pending`

---

### Sub-Task 3: Production Distribution & Packaging Guidelines
- **Intent**: Formulate comprehensive, production-ready distribution instructions for the IBM Maximo Developer Configuration Tools extension, adhering to IBM Maximo and VSCode/Bob IDE standards.
- **Expected Outcomes**:
  - Detailed guidelines covering VSIX packaging, semantic versioning, GitHub Releases automation, automated curl installer pipeline, GitHub Pages hosting, and enterprise governance.
- **Todo List**:
  - [ ] Document extension packaging workflow (`vsce package`, manifest rules, engine compatibility for VSCode and Bob IDE).
  - [ ] Document release lifecycle and GitHub Releases API contract expected by `install.sh`.
  - [ ] Document GitHub Pages deployment pipeline and hosting standards.
  - [ ] Document enterprise deployment best practices (air-gapped environments, corporate proxies, security checksums).
- **Relevant Context**:
  - `docs/scripts/install.sh`
  - `DEPLOYMENT.md`
  - IBM Maximo Application Framework (MAF) compatibility requirements (MAS 9.1.21+, MAS 9.2.1+)
- **Status**: `[ ] pending`

---

### Sub-Task 4: Comprehensive Audit Report Generation
- **Intent**: Compile a complete, professional report containing the link validation matrix, corrected URLs with root cause analysis, and the end-to-end extension distribution & deployment manual.
- **Expected Outcomes**:
  - A structured, publication-ready report satisfying all prompt requirements.
- **Todo List**:
  - [ ] Section 1: Complete Link Inventory & Validation Status Matrix.
  - [ ] Section 2: Corrected Links, Broken Reference Inventory & Root Cause Analysis.
  - [ ] Section 3: Summary of Applied Code/Documentation Fixes.
  - [ ] Section 4: Comprehensive Extension Distribution, Packaging & Deployment Guide.
- **Relevant Context**:
  - Findings from Sub-Tasks 1, 2, and 3.
- **Status**: `[ ] pending`
