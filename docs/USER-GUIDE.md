# Quick Start User Guide: IBM Maximo Local Dev Mode Extension

This guide provides end-to-end instructions for installing, configuring, using, and troubleshooting the **Maximo Developer Configuration Tools** extension in Visual Studio Code or IBM Bob IDE.

---

## 📑 Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Installation Options](#2-installation-options)
   - [Automated Shell Installer](#option-a-automated-installer-recommended)
   - [Manual VSIX Installation](#option-b-manual-vsix-installation)
3. [Connecting to Maximo Application Suite (MAS)](#3-connecting-to-maximo-application-suite-mas)
4. [Core Workflows](#4-core-workflows)
   - [Downloading Applications](#step-1-downloading-an-application)
   - [Editing XML & JavaScript Controllers](#step-2-editing-and-configuring)
   - [Live Previewing](#step-3-live-previewing)
   - [Diffing Local Changes Against Server](#step-4-diff-and-compare)
   - [Publishing Changes](#step-5-publishing-back-to-mas)
5. [Keyboard Shortcuts & Command Palette](#5-keyboard-shortcuts--command-palette)
6. [Troubleshooting & Common Errors](#6-troubleshooting--common-errors)

---

## 1. Prerequisites

Before installing the extension, ensure your environment meets the following requirements:

* **Editor:** Visual Studio Code (v1.80+) or IBM Bob IDE
* **Runtime:** Node.js (v18.x or v20.x LTS) — `node -v`
* **Network & Access:** Network access to your IBM Maximo Application Suite / Manage server with an active user account and API Key.
* **MAS Compatibility:** Maximo Application Suite (MAS) version **9.1.21+** or **9.2.1+**.

---

## 2. Installation Options

### Option A: Automated Installer (Recommended)

Run one of the following commands in your terminal:

```bash
# Auto-detects VSCode or Bob IDE
curl -fsSL https://ibm-mas.github.io/maf-local-dev-mode/scripts/install.sh | bash

# Target specifically for IBM Bob IDE
curl -fsSL https://ibm-mas.github.io/maf-local-dev-mode/scripts/install.sh | bash -s bob

# Target specifically for VSCode
curl -fsSL https://ibm-mas.github.io/maf-local-dev-mode/scripts/install.sh | bash -s vscode
```

### Option B: Manual VSIX Installation

1. Download the latest `.vsix` file from the [GitHub Releases page](https://github.com/ibm-mas/maf-local-dev-mode/releases/latest).
2. Install via command line:
   ```bash
   bobide --install-extension maximo-developer-configuration-tools-0.0.1-beta.6.vsix
   # or
   code --install-extension maximo-developer-configuration-tools-0.0.1-beta.6.vsix
   ```
3. Alternatively, in your editor:
   - Open the **Extensions** panel (`Ctrl+Shift+X` / `Cmd+Shift+X`).
   - Click the **`...` (Views and More Actions)** menu at the top right of the Extensions panel.
   - Select **Install from VSIX...** and choose the downloaded file.

---

## 3. Connecting to Maximo Application Suite (MAS)

1. Open the Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`).
2. Type and select: `Maximo: Configure Server Connection`.
3. Provide your server details when prompted:
   - **Server URL:** e.g., `https://main.manage.masdomain.com/maximo`
   - **Authentication Type:** Select `API Key` (Recommended) or `Username / Password`.
   - **API Key:** Paste your user API Key generated from Maximo Manage.
4. The status bar at the bottom will display **Maximo: Connected** once authenticated.

---

## 4. Core Workflows

### Step 1: Downloading an Application
1. Run `Maximo: Download Application` from the Command Palette.
2. Select your target application from the list (e.g., `TECHMOBILE`, `INSPECTION`, etc.).
3. Choose or confirm the local destination folder.
4. The extension pulls the application files into your workspace:
   - `app.xml` (UI layouts, datasources, pages, dialogs)
   - `app.js` / controllers (Custom business logic, event handlers)
   - `schema/` (Datasource metadata and object structures)

### Step 2: Editing and Configuring
* Edit `app.xml` using syntax highlighting, schema validation, and IntelliSense auto-completion.
* Implement custom client scripts in the JavaScript controller files.

### Step 3: Live Previewing
1. Run `Maximo: Open Live Preview` or click the **Preview** icon in the editor toolbar.
2. The interactive web preview renders the application layout inside a simulated device viewport.
3. Edits made in `app.xml` reflect live in the preview pane.

### Step 4: Diff and Compare
1. Run `Maximo: Diff with Server Version`.
2. A side-by-side color-coded editor compares your local files with the active version on the Maximo server to prevent accidental overwrites.

### Step 5: Publishing Back to MAS
1. Run `Maximo: Publish Application Delta`.
2. Confirm the target environment and application ID.
3. The extension compiles and uploads the delta changes back to Maximo Manage.

---

## 5. Keyboard Shortcuts & Command Palette

| Command | Action | Recommended Shortcut |
|---|---|---|
| `Maximo: Configure Server Connection` | Set or update MAS server credentials | — |
| `Maximo: Download Application` | Pull application definition to local workspace | `Ctrl+Alt+M D` / `Cmd+Option+M D` |
| `Maximo: Open Live Preview` | Launch local responsive preview pane | `Ctrl+Alt+M P` / `Cmd+Option+M P` |
| `Maximo: Diff with Server Version` | Compare local file with server version | `Ctrl+Alt+M C` / `Cmd+Option+M C` |
| `Maximo: Publish Application Delta` | Deploy changes to Maximo Manage | `Ctrl+Alt+M U` / `Cmd+Option+M U` |

---

## 6. Troubleshooting & Common Errors

| Issue | Cause | Solution |
|---|---|---|
| **Command 'code' or 'bob' not found** | Editor CLI is not in system PATH | In VSCode/Bob: Press `Cmd+Shift+P` -> type `Shell Command: Install 'code' (or 'bob') command in PATH`. |
| **Authentication Failed (401/403)** | Invalid or expired API Key | Re-run `Maximo: Configure Server Connection` and generate a fresh API key in Maximo Manage user profile. |
| **Cannot preview application** | Node.js runtime missing or incompatible | Install Node.js v18 or v20 LTS from [nodejs.org](https://nodejs.org/). |
| **Server version mismatch error** | MAS version older than 9.1.21 | Verify that your backend Maximo Manage instance is upgraded to MAS 9.1.21+ or MAS 9.2.1+. |
| **Changes not appearing after publish** | Browser or device cache in Maximo mobile app | Clear the offline cache in the Maximo mobile client or browser and reload the application. |
