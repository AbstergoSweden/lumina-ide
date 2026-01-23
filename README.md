# Lumina IDE

A local-first, secure, AI-enhanced mini-IDE for macOS.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![CI](https://github.com/AbstergoSweden/lumina-ide/actions/workflows/ci.yml/badge.svg)
![Platform](https://img.shields.io/badge/platform-macOS-lightgrey.svg)
![Electron](https://img.shields.io/badge/electron-29.x-47848F.svg)

## Features

- **🔒 Local-First**: Your files stay on your disk. No cloud sync required.
- **🔐 Secure Storage**: API keys stored in macOS Keychain via Electron's safeStorage.
- **🤖 Multi-Provider AI**: Integration with Venice.ai, Google Gemini, and OpenAI-compatible APIs.
- **📁 Folder Ingest**: Open any folder and browse files in a VSCode-like tree.
- **✏️ Monaco Editor**: Full-featured code editor with syntax highlighting.
- **🔧 Tool Use**: AI can list directories, read files, and search your project.

## Installation

### Homebrew (Recommended)

```bash
# Homebrew cask distribution is not published by default.
# If you maintain your own tap, you can use the cask template in `Casks/lumina-ide.rb`.
```

### Manual Download

1. Go to [Releases](https://github.com/AbstergoSweden/lumina-ide/releases)
2. Download the latest `.dmg` file
3. Open the DMG and drag Lumina IDE to Applications
4. Open from Applications (first launch may require right-click → Open)

## Development

### Prerequisites

- Node.js 18+ (recommend using [nvm](https://github.com/nvm-sh/nvm))
- macOS 11.0+ (Big Sur or later)

### Setup

```bash
# Clone the repository
git clone https://github.com/AbstergoSweden/lumina-ide.git
cd lumina-ide

# Install dependencies
npm install

# Run in development mode
npm run dev
```

This starts Vite dev server and Electron with hot reload.

This starts Vite dev server and Electron with hot reload.

### Quality Checks

Run the full suite of checks (build, test, lint) before committing:

```bash
npm run preflight
```

### Project Structure

```text
lumina-ide/
├── src/                    # React application (renderer)
│   ├── components/         # UI components
│   ├── services/           # Business logic (LLM, crypto, storage)
│   ├── App.tsx             # Main application component
│   ├── index.tsx           # Entry point
│   └── types.ts            # TypeScript interfaces
├── electron/               # Electron main process
│   ├── main.ts             # Main process entry
│   └── preload.ts          # Preload script (IPC bridge)
├── build/                  # Build resources (icons, entitlements)
├── Casks/                  # Homebrew Cask template
└── scripts/                # Helper scripts
```

## Building

### Development Build

```bash
npm run build
```

### Production Package (DMG + ZIP)

```bash
npm run dist
```

Artifacts are output to `release/`:

- `Lumina.IDE-{version}-mac-universal.dmg`
- `Lumina.IDE-{version}-mac-universal.zip`

### Code Signing & Notarization

For distribution, you'll need to sign and notarize the app:

1. Set up Apple Developer credentials as environment variables:

   ```bash
   export APPLE_ID="your@email.com"
   export APPLE_APP_SPECIFIC_PASSWORD="xxxx-xxxx-xxxx-xxxx"
   export APPLE_TEAM_ID="XXXXXXXXXX"
   ```

2. Run the build:

   ```bash
   npm run dist:publish
   ```

## Configuration

### AI Providers

Open Settings (gear icon) to configure:

| Provider | Required | Notes |
| ---------- | ---------- | ------- |
| Venice.ai | API Key | Default provider. Get key at [venice.ai](https://venice.ai) |
| Gemini | API Key | Google AI. Get key at [makersuite.google.com](https://makersuite.google.com) |
| OpenAI | API Key + Base URL | Works with OpenAI or any compatible API |

### Thinking Mode

Enable "Thinking" toggle to use extended reasoning models (Gemini Flash Thinking).

## Homebrew Cask Publishing

To publish updates to your Homebrew tap:

1. Create a tap repo (e.g., `github.com/<you>/homebrew-lumina`)
2. After each release, update the cask:

   ```bash
   ./scripts/update-cask.sh v1.0.1 <you>
   ```

3. Copy `Casks/lumina-ide.rb` to your tap repo and commit

## Security

See [SECURITY.md](SECURITY.md) for:

- Threat model
- Secret storage details
- CSP policy
- Vulnerability reporting

## License

MIT License - see [LICENSE](LICENSE) for details.

## Contributing

Contributions welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Submit a pull request

## Acknowledgments

- [Electron](https://electronjs.org)
- [Monaco Editor](https://microsoft.github.io/monaco-editor/)
- [Vite](https://vitejs.dev)
- [Tailwind CSS](https://tailwindcss.com)
