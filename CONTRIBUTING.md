# Contributing to LifeHub

Thanks for helping make everyday life a little easier to organize.

## Before you start

- Check existing issues and pull requests to avoid duplicate work.
- For substantial changes, open an issue first to discuss the user problem and proposed approach.
- Keep pull requests focused and explain the motivation, implementation, and trade-offs.

## Local setup

Requirements: Node.js 26 (or Node.js 22.13+) and npm, matching the project's runtime configuration.

```bash
npm install
npm run dev
```

Before opening a pull request, run:

```bash
npm run typecheck
npm run build
```

## Engineering expectations

- Use TypeScript and keep strict type checking enabled.
- Prefer small, composable components and clear names.
- Make all interactive controls keyboard accessible and provide accessible labels.
- Support narrow mobile screens as well as desktop layouts.
- Respect reduced-motion preferences.
- Never commit credentials, tokens, private user data, or production data.
- Do not present mock data as real integrations or verified financial information.
- Add or update tests when introducing business-critical behavior.

## Pull requests

Include:
1. The user problem being solved.
2. A concise summary of the change.
3. Screenshots or a short recording for visual changes.
4. Validation steps and known limitations.
5. Any relevant security, privacy, or data migration considerations.

By contributing, you agree that your contributions are provided under the repository's MIT license.
