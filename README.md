# LifeHub

**Your life, thoughtfully organized.**

LifeHub is an open-source concept for a personal life management platform across web and mobile. The goal is to bring everyday planning, personal finance, shopping lists, habit tracking, and AI-assisted organization into one calm, coherent workspace.

> **Project status: early prototype.** The current release is a responsive local-first prototype. Overview summaries read records from the local Planner, Finance, Shopping, and Habits modules; they are not connected to real financial accounts or external services.

## Product vision

Everyday responsibilities are scattered across disconnected tools. LifeHub explores a unified space where people can understand their day, organize priorities, and build routines without unnecessary complexity.

### Product areas

| Area | Purpose | Status |
| --- | --- | --- |
| Overview | Daily snapshot and priorities | Prototype |
| Planner | Tasks, calendar, and reminders | Local task prototype |
| Finance | Manual income and expense tracking, budgets, category summaries | Local-first MVP; no bank integrations |
| Shopping | Personal list with quantities, categories, filters, and CSV export | Local-first MVP; no sync |
| Habits | Custom weekly routines, check-ins, history, and streaks | Local-first MVP; no sync |
| Family | Household chores and shared shopping preview | Local preview; no accounts or sync |
| Friends & Shared Events | Friend connections, collaborative calendar events, and shared expense tracking | Planned; specification available |
| Vault | Organization of important documents | Planned |
| Life AI | Optional assistant across LifeHub data | Planned; no AI service connected |

## Backend preparation

- Safe Supabase public-configuration validation and empty environment template are prepared; no provider project, authentication session, database connection, or cloud sync is active yet. See [Backend bootstrap](./docs/BACKEND_BOOTSTRAP.md) and [ADR-001](./docs/ADR-001-AUTH-DATABASE.md).

## Current functionality

- Responsive premium dark-mode dashboard for desktop and mobile.
- Sidebar navigation between product areas.
- Planner task creation, editing, completion, reopening, and deletion.
- Due dates, priorities, and categories for planner tasks.
- Planner month, week, and day calendar views with date navigation and quick task creation for a selected day.
- Planner search and status, category, and due-date filters (today, next 7 days, and overdue), with overdue task indicators.
- Planner data validation and browser-local persistence shared with the dashboard overview.
- Dashboard daily priorities and completion progress are derived from the same Planner task records; no separate demo task list is maintained.
- Versioned JSON backup export and validated import with replacement confirmation.
- Personal Shopping module with validated local storage, quantities, categories, combined search/filters, purchase tracking, and CSV export.
- Habits tracker with custom weekly schedules, editable daily check-ins, history, current/best streaks, and weekly consistency stats.
- Family local interactive preview for household tasks and shopping; no real invitations, accounts, or synchronization.
- Provider-independent, unit-tested domain helpers for friend-request state transitions and exact integer-minor-unit expense split validation (not yet connected to accounts or a backend).
- Loading, error, and not-found route states.
- Web app manifest and install-oriented metadata.
- GitHub Actions checks for unit tests, production dependency audit, TypeScript validation, and production builds.

The current prototype does **not** include accounts, authentication, server-side storage, multi-device synchronization, friend connections, shared events, live financial integrations, secure document storage, or an AI backend. Overview finance, shopping, and habit summaries are derived from browser-local records. Planner, Finance, Shopping, Habits, and Family preview data are stored in the current browser profile; Family is not yet a real multi-account collaboration feature. Planner backups are manual JSON files; there is no automatic cloud backup.

## Technology

- Next.js 16 App Router
- React 19
- TypeScript (strict mode)
- Lucide icons
- GitHub Actions

## Requirements

- Node.js 26 LTS (Node.js 22.13+ is supported)
- npm

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Quality checks

```bash
npm test
npm run typecheck
npm run build
```

Pull requests targeting `main` run the unit tests, production dependency audit, TypeScript validation, and production build through GitHub Actions.

## Privacy and security

The current task prototype stores data only in the browser's local storage. Do not use it for passwords, financial credentials, identity documents, or other sensitive information. There is no account system or cloud synchronization yet.

Read [SECURITY.md](./SECURITY.md) for vulnerability reporting, [CONTRIBUTING.md](./CONTRIBUTING.md) for development guidelines, [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for the proposed technical direction, and [docs/PRODUCT_ROADMAP.md](./docs/PRODUCT_ROADMAP.md) for planned release phases, and [docs/SHARED_EXPERIENCE_SPEC.md](./docs/SHARED_EXPERIENCE_SPEC.md) for the planned Friends, Shared Events, and Shared Expenses module, [docs/LIFEHUB_PAY_SPEC.md](./docs/LIFEHUB_PAY_SPEC.md) for the future payment-request architecture, [docs/POSTGRES_SCHEMA_PROPOSAL.sql](./docs/POSTGRES_SCHEMA_PROPOSAL.sql) for the provider-independent relational schema draft, [docs/SECURITY_THREAT_MODEL.md](./docs/SECURITY_THREAT_MODEL.md) for authentication, authorization, and beta security gates, [docs/BACKEND_API_CONTRACT.md](./docs/BACKEND_API_CONTRACT.md) for the planned versioned backend API, and [docs/ADR-001-AUTH-DATABASE.md](./docs/ADR-001-AUTH-DATABASE.md) for the authentication/database provider evaluation, and [docs/TRANSACTION_OUTBOX_DESIGN.md](./docs/TRANSACTION_OUTBOX_DESIGN.md) for atomic shared workflows and reliable notification delivery, and [docs/FAMILY_MODE_SPEC.md](./docs/FAMILY_MODE_SPEC.md) for the household collaboration design.

## Roadmap

### Foundation
- [x] Establish repository, product direction, and MIT license
- [x] Build responsive dashboard prototype
- [x] Add local task creation, completion, and persistence
- [x] Add loading, error, and not-found states
- [x] Add CI checks and contributor/security documentation

### Core product
- [ ] Design a coherent domain model and database schema
- [ ] Add authentication, account recovery, and user-owned data
- [ ] Build a complete planner with dates, priorities, and reminders
- [ ] Build shopping lists with categories and recurring items
- [ ] Build finance tracking with explicit manual entry first
- [ ] Build habit routines and progress history
- [ ] Add export, backup, and account deletion workflows

### Platform and intelligence
- [ ] Add secure multi-device synchronization
- [ ] Evaluate a cross-platform mobile strategy
- [ ] Design privacy controls and permissions for AI features
- [ ] Add AI assistance only after core data flows and safeguards are established
- [ ] Add automated component and end-to-end tests
- [ ] Conduct accessibility, performance, and security reviews

## Product principles

1. **Privacy by design** — collect as little as possible and make data use understandable.
2. **User control** — users should be able to export and delete their information.
3. **Honest functionality** — clearly distinguish working features, previews, and planned integrations.
4. **Accessible by default** — keyboard support, readable contrast, and responsive layouts.
5. **Modular architecture** — each life area should work independently and connect through clear interfaces.
6. **Useful without AI** — core planning should remain dependable even when AI is unavailable.

## Quality assurance

The automated CI checks and a practical browser/device test plan are documented in [docs/MANUAL_QA.md](./docs/MANUAL_QA.md). Manual testing is still required for real keyboard, screen-reader, mobile, and cross-tab behavior.

## Contributing

Issues and focused pull requests are welcome. Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before submitting changes.

## License

MIT. See [LICENSE](./LICENSE).

## Current implementation status

The active development branch includes an initial Planner route with task creation, editing, completion, reopening, deletion, due dates, priorities, categories, search, status filters, and quick due-date views for today, the next seven days, and overdue tasks. Planner data is stored locally in the current browser and is not yet synchronized across devices or accounts. The dashboard's finance, shopping, and habit summaries remain illustrative previews until their dedicated modules are implemented.


## Family collaboration

- [LifeHub Family specification](./docs/FAMILY_MODE_SPEC.md) — private household spaces for up to four accounts, assigned chores, and shared shopping.


The Overview dashboard now reads browser-local summaries from Planner, Finance, Shopping, and Habits and combines recent activity. It remains device-local and does not provide account-based synchronization.
