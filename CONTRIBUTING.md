# Contributing to Lumina IDE

First off, thank you for considering contributing to Lumina IDE! It's people like you that make tools like this possible.

## 🤝 Code of Conduct

By participating in this project, you are expected to uphold our Code of Conduct (standard Contributor Covenant). Please be respectful and inclusive.

## 🛠️ How Can I Contribute?

### Reporting Bugs

- **Ensure the bug was not already reported** by searching on GitHub under [Issues](https://github.com/AbstergoSweden/lumina-ide/issues).
- If you're unable to find an open issue addressing the problem, [open a new one](https://github.com/AbstergoSweden/lumina-ide/issues/new). Be sure to include a **title and clear description**, as many relevant information as possible, and a **code sample** or an **executable test case** demonstrating the expected behavior that is not occurring.

### Suggesting Enhancements

- Open a new issue with the **Feature Request** template.
- Explain **why** this enhancement would be useful to most Lumina IDE users.

### Pull Requests

1. **Fork** the repo and create your branch from `main`.
2. If you've added code that should be tested, add tests.
3. If you've changed APIs, update the documentation.
4. Ensure the test suite passes (`npm run preflight`).
5. Make sure your code lints (`npm run lint`).
6. Issue that pull request!

## 💻 Development Workflow

```bash
# Install deps
npm install

# Run dev mode
npm run dev

# Run full quality check (Test + Lint + Build)
npm run preflight
```

## 🎨 Style Guide

- **TypeScript**: Strict mode enabled. No `any`.
- **Formatting**: Prettier is standard.
- **Commits**: Follow [Conventional Commits](https://www.conventionalcommits.org/) (e.g., `feat: add new tool`, `fix: crash on load`).

Thank you for your contributions!
