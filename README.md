# IBM Maximo Application Framework (MAF) Local Configuration & Dev Mode

> **Maximo Developer Configuration Tools** — An extension for Visual Studio Code and IBM Bob IDE that enables application configurators and developers to download, modify, preview, diff, and publish IBM Maximo Application Framework (MAF) mobile and web applications directly from their local editor.

[![Documentation](https://img.shields.io/badge/docs-live%20site-blue.svg)](https://ibm-mas.github.io/maf-local-dev-mode/)
[![Compatibility](https://img.shields.io/badge/MAS-9.1.21%2B%20%7C%209.2.1%2B-green.svg)](https://ibm-mas.github.io/maf-local-dev-mode/features.html)
[![License](https://img.shields.io/badge/License-IBM-blue.svg)](LICENSE)

---

## 🌐 Quick Links

- 📖 **Documentation & Guides:** [https://ibm-mas.github.io/maf-local-dev-mode/](https://ibm-mas.github.io/maf-local-dev-mode/)
- 🚀 **Installation Guide:** [https://ibm-mas.github.io/maf-local-dev-mode/install.html](https://ibm-mas.github.io/maf-local-dev-mode/install.html)
- ⚡ **Features Deep Dive:** [https://ibm-mas.github.io/maf-local-dev-mode/features.html](https://ibm-mas.github.io/maf-local-dev-mode/features.html)
- 📦 **Manual VSIX Installation:** [https://ibm-mas.github.io/maf-local-dev-mode/manual.html](https://ibm-mas.github.io/maf-local-dev-mode/manual.html)
- 🐛 **Issue Tracker:** [https://github.com/ibm-mas/maf-local-dev-mode/issues](https://github.com/ibm-mas/maf-local-dev-mode/issues)

---

## ⚡ Quick Installation

You can install the **Maximo Developer Configuration Tools** extension automatically using the official installer script:

### Automatic Installation (Auto-detects VSCode or IBM Bob IDE)
```bash
curl -fsSL https://ibm-mas.github.io/maf-local-dev-mode/scripts/install.sh | bash
```

### Install Specifically for IBM Bob IDE
```bash
curl -fsSL https://ibm-mas.github.io/maf-local-dev-mode/scripts/install.sh | bash -s bob
```

### Install Specifically for VSCode
```bash
curl -fsSL https://ibm-mas.github.io/maf-local-dev-mode/scripts/install.sh | bash -s vscode
```

### Manual VSIX Installation
1. Download the latest `.vsix` package from [GitHub Releases](https://github.com/ibm-mas/maf-local-dev-mode/releases/latest).
2. Install via command line:
   ```bash
   # IBM Bob IDE
   bobide --install-extension maximo-developer-configuration-tools-0.0.1-beta.6.vsix

   # Visual Studio Code
   code --install-extension maximo-developer-configuration-tools-0.0.1-beta.6.vsix
   ```
   *Or in your editor: Open Extensions view (`Ctrl+Shift+X` / `Cmd+Shift+X`) -> Click `...` (Views and More Actions) -> Select **Install from VSIX...***

---

## ✨ Key Features

- **Direct Server Connectivity:** Connect securely to Maximo Manage / MAS environments using API keys or credentials.
- **Local Application Workspace:** Download application XML definitions, JavaScript controllers, and schema files into your local workspace.
- **Real-Time Live Preview:** Preview changes locally with simulated device frames and live rendering before publishing.
- **Visual Diff & Merge:** Compare your local changes against the server version with color-coded side-by-side diffing.
- **Delta Publishing:** Publish updated application artifacts back to Maximo Application Suite with a single click or command.
- **Offline Cache:** Work with cached application definitions when disconnected from the network.

---

## 📋 Compatibility & Prerequisites

| Requirement | Supported Version / Details |
|---|---|
| **IBM Maximo Application Suite (MAS)** | MAS 9.1.21+ and MAS 9.2.1+ |
| **Supported IDEs** | Visual Studio Code (v1.80+) or IBM Bob IDE |
| **Runtime Environment** | Node.js v18.x or v20.x LTS |
| **CLI Utilities** | `curl`, `bash`, `git` |

> ℹ️ **Note:** Local Dev Mode is designed for configuring, customizing, and delta-publishing existing applications. To create or clone brand new MAF applications from scratch, use the standard MAF Tooling container first, then manage and edit them using Local Dev Mode.

---

## 🛠️ Repository Architecture

This repository hosts the official documentation site and remote installation scripts:

```
maf-local-dev-mode/
├── docs/                   # GitHub Pages static documentation root
│   ├── index.html          # Documentation landing page
│   ├── install.html        # Step-by-step installation instructions
│   ├── features.html       # Feature specifications and usage guide
│   ├── manual.html         # Manual VSIX download and offline setup
│   ├── images/             # Vector branding and site icons
│   │   └── favicon.svg     # Carbon-styled favicon asset
│   ├── js/
│   │   └── main.js         # Interactive site features (copy, tabs, search)
│   └── scripts/
│       └── install.sh      # Automated bash installer script
├── .github/
│   └── ISSUE_TEMPLATE/     # Standardized bug report and feature request templates
├── DEPLOYMENT.md           # Documentation site deployment and hosting guide
├── LINK-ANALYSIS-AND-DISTRIBUTION-REPORT.md # Full link verification & audit report
├── BUILD-VSIX-AGENT-PROMPT.md # Automated build prompt for .vsix generation
└── README.md               # Repository overview and quickstart
```

---

## 🤝 Support & Contributing

- **Report a Bug:** Submit issues via [GitHub Issues](https://github.com/ibm-mas/maf-local-dev-mode/issues) using our [bug report template](.github/ISSUE_TEMPLATE/bug_report.md).
- **Request a Feature:** Submit feature ideas via [Feature Request](.github/ISSUE_TEMPLATE/feature_request.md).
- **Community Discussions:** Join the conversation on [GitHub Discussions](https://github.com/ibm-mas/maf-local-dev-mode/discussions).

---

## 📄 License

Copyright &copy; IBM Corporation. Licensed under IBM terms.
