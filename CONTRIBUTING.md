# Contributing to Lumina IDE

Thank you for your interest in contributing! This document provides guidelines for contributing to Lumina IDE.

## Development Setup

1. **Fork and clone** the repository
2. **Install dependencies**:

   ```bash
   npm install
   ```

3. **Run in development mode**:

   ```bash
   npm run dev
   ```

## Workflow

1. Create a feature branch: `git checkout -b feature/your-feature`
2. Make your changes
3. Run tests: `npm test`
4. Run linting: `npm run lint`
5. Commit using [Conventional Commits](https://conventionalcommits.org):
   - `feat:` New feature
   - `fix:` Bug fix
   - `docs:` Documentation
   - `test:` Tests
   - `chore:` Maintenance
6. Push and create a Pull Request

## Code Standards

- **TypeScript**: All code must be typed
- **React**: Use functional components and hooks
- **Testing**: Add tests for new features
- **Linting**: Code must pass ESLint

## Pull Request Guidelines

- Keep PRs focused and small
- Update documentation for user-facing changes
- Add tests for bug fixes (regression tests)
- Ensure CI passes before requesting review

## Reporting Issues

- Use the issue templates
- Include reproduction steps
- Include environment details (OS, Node version)

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
