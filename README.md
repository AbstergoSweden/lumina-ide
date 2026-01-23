<div align="center">

  <img src="https://raw.githubusercontent.com/AbstergoSweden/lumina-ide/main/build/icon.icns" alt="Lumina IDE Logo" width="128" height="128" />

# Lumina IDE

  **The Privacy-First AI Development Environment**

  [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](https://opensource.org/licenses/MIT)
  [![Platform](https://img.shields.io/badge/Platform-macOS-lightgrey.svg?style=flat-square)](https://www.apple.com/macos)
  [![Electron](https://img.shields.io/badge/Electron-29.x-47848F.svg?style=flat-square&logo=electron)](https://electronjs.org/)
  [![React](https://img.shields.io/badge/React-18.x-61DAFB.svg?style=flat-square&logo=react)](https://react.dev/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6.svg?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
  [![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square)](http://makeapullrequest.com)

  <p align="center">
    <a href="#features">Features</a> •
    <a href="#installation">Installation</a> •
    <a href="#development">Development</a> •
    <a href="#security">Security</a> •
    <a href="#contributing">Contributing</a>
  </p>

</div>

---

## ⚡️ Overview

**Lumina IDE** is a next-generation code editor built for the AI era, with a strict **Local-First** philosophy. Unlike cloud-based AI editors that stream your codebase to remote servers, Lumina runs entirely on your machine.

It integrates powerful AI models (Gemini, Venice.ai, OpenAI) directly into your workflow while keeping your files, keys, and context secure on your disk.

## ✨ Features

<table>
  <tr>
    <td width="50%">
      <h3>🔒 Local-First Architecture</h3>
      <p>Your code never leaves your machine. We use standard file system access and Electron's secure IPC to ensure your IP remains yours.</p>
    </td>
    <td width="50%">
      <h3>🤖 Multi-Model AI</h3>
      <p>Seamlessly switch between <b>Google Gemini 2.0</b>, <b>Venice.ai</b> (Privacy Focused), and <b>OpenAI</b> compatible models.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <h3>🛠️ Agentic Tooling</h3>
      <p>The AI isn't just a chatbot. It can <b>read files</b>, <b>search your project</b>, and <b>list directories</b> to understand your specific context.</p>
    </td>
    <td width="50%">
      <h3>🔐 Enterprise Security</h3>
      <p>API keys are encrypted using <b>macOS Keychain</b> via Electron <code>safeStorage</code>. Zero telemetry. Zero data retention.</p>
    </td>
  </tr>
</table>

- **Monaco Editor**: The same battle-tested editor core as VS Code.
- **Context-Aware**: AI understands your project structure and file contents.
- **Thinking Mode**: Enable extended reasoning for complex architectural problems (Gemini Flash Thinking).
- **Modern UI**: Sleek, dark-themed interface built with Tailwind CSS.

## 📥 Installation

### Homebrew (macOS)

The recommended way to install on macOS.

```bash
brew tap AbstergoSweden/homebrew-lumina
brew install --cask lumina-ide
```

### Manual Download

1. Go to the [Releases](https://github.com/AbstergoSweden/lumina-ide/releases) page.
2. Download the latest `Lumina-IDE-x.x.x-mac-universal.dmg`.
3. Drag to your **Applications** folder.

## 🛠️ Development

We welcome contributions! Here's how to set up your local environment.

### Prerequisites

- **Node.js**: v18 or higher
- **macOS**: 11.0 (Big Sur) or later (for Desktop app)

### Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/AbstergoSweden/lumina-ide.git
cd lumina-ide

# 2. Install dependencies
npm install

# 3. Start Development Server (Vite + Electron)
npm run dev
```

### Build Distribution

To create a production-ready `.dmg`:

```bash
npm run dist
```

## 🛡️ Security Policy

Lumina IDE takes security seriously.

- **Storage**: Keys are encrypted at rest using OS-level security (Keychain).
- **Network**: Direct connections to AI providers only. No proxy servers.
- **Update**: Auto-update verification via GitHub Releases.

For full details, please read our [SECURITY.md](SECURITY.md).

## 🤝 Contributing

We believe in the power of open source. If you have ideas, bug reports, or PRs, please check our [Contributing Guide](CONTRIBUTING.md).

1. Fork it (`https://github.com/AbstergoSweden/lumina-ide/fork`)
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

Distributed under the MIT License. See [LICENSE](LICENSE) for more information.

---

<div align="center">
  <sub>Built with ❤️ by the Lumina Team. Code responsibly.</sub>
</div>
