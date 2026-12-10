# LifeHub

**Your life, thoughtfully organized.**

LifeHub is an open-source concept for a personal life management platform across web and mobile. It aims to bring everyday planning, personal finance, shopping lists, habit tracking, and AI-assisted organization into one calm, privacy-conscious experience.

> **Project status:** Early prototype. This repository contains the first responsive web dashboard preview. Features and sample figures shown in the UI are illustrative and are not connected to real financial accounts or external services.

## Vision

People often spread their everyday responsibilities across many disconnected apps. LifeHub explores a unified workspace where users can see what matters, plan their time, and build helpful routines.

## Planned modules

- **Overview** — a clear daily snapshot.
- **Planner** — tasks, calendar, and reminders.
- **Finance** — budgets, income, expenses, and savings goals.
- **Shopping** — reusable shopping lists and purchase planning.
- **Habits** — routines and progress tracking.
- **Vault** — secure organization of important documents.
- **Life AI** — an optional assistant that can help users work with their own LifeHub data, with explicit confirmation for sensitive actions.

## Current prototype

The first dashboard includes responsive navigation, sample overview cards, an interactive task checklist, and a local add-task interaction. It does not yet include authentication, cloud synchronization, real financial integrations, document storage, or an AI backend.

## Tech stack

- Next.js 14
- React 18
- TypeScript
- Lucide icons

## Getting started

Requirements: Node.js 20 or later and npm.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Roadmap

- [x] Establish project repository and product direction
- [x] Build first responsive dashboard prototype
- [ ] Add persistent task and planner data
- [ ] Add authentication and user-owned data
- [ ] Build finance and shopping workflows
- [ ] Add habits and document organization
- [ ] Design a secure, provider-independent AI integration
- [ ] Add automated tests, accessibility checks, and deployment workflows

## Principles

1. Privacy and data ownership by design.
2. Useful free core functionality.
3. Accessible, responsive, and understandable UX.
4. Modular architecture and community-friendly development.
5. Honest product status: no invented users, metrics, or integrations.

## Contributing

Issues and thoughtful pull requests are welcome. Please avoid submitting secrets, API keys, or personal data.

## License

MIT. See [LICENSE](./LICENSE).
