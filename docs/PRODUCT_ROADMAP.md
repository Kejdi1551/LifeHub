# LifeHub — Product Roadmap

**Status:** Working plan. Dates are intentionally omitted until scope and available resources are agreed.

## Product promise

LifeHub should help a person answer three questions quickly:

1. What needs my attention?
2. What is happening with my everyday responsibilities?
3. What is the next useful action I can take?

The product should remain valuable without an AI subscription or third-party integrations.

## Phase 0 — Foundation

**Goal:** A stable, accessible application shell.

- [x] Repository and product direction
- [x] Responsive dashboard prototype
- [x] Local task creation and completion
- [x] Browser-local task persistence
- [x] Loading, error, and not-found states
- [x] CI workflow and project documentation
- [x] Cross-tab Planner updates and refresh of date-based views on return to the app
- [ ] Lockfile and reproducible dependency installation
- [ ] Linting, unit tests, and accessibility checks

**Exit gate:** CI passes consistently; install and build are reproducible; prototype limitations are visible.

## Phase 1 — Personal planner MVP

**Goal:** A genuinely useful planner for one user.

- [ ] Task title, notes, due date, time, priority, and status
- [x] Today and upcoming due-date filters; completed status view
- [x] Edit, complete, reopen, and delete tasks
- [x] Confirmation before deleting a task
- [x] Search and filters (text, status, category, and due date)
- [x] Month, week, and day calendar views with timezone-safe date navigation
- [ ] Recurring tasks with clear recurrence rules
- [ ] Reminders with user-controlled preferences
- [x] Manual JSON export and validated backup import
- [ ] Automated backup reminders and cloud backup

**Exit gate:** Planner data survives refreshes and is covered by tests. No fake sample values are presented as user data.

## Phase 2 — Accounts and synchronization

**Goal:** Secure personal accounts across devices.

- [ ] Select and integrate a maintained authentication provider
- [ ] Account recovery and session management
- [ ] Persistent database with migrations
- [ ] Server-side ownership and authorization checks
- [ ] Multi-device synchronization
- [ ] Account export and deletion
- [ ] Backup and restore drills

**Exit gate:** Security review of authentication, authorization, privacy, and recovery.

## Phase 3 — Friends and collaboration

**Goal:** Let users safely plan together and keep shared events synchronized.

- [ ] Evaluate and select authentication, database, and deployment providers
- [ ] Public usernames with private profile fields
- [ ] Friend search, requests, accept/decline, remove, block, and unblock
- [ ] Invitation rate limits, revocable links, and abuse controls
- [ ] Shared event creation, invitation, acceptance, editing, cancellation, and leaving
- [ ] Shared calendar views based on accepted event membership
- [ ] Organizer/participant roles and server-enforced permissions
- [ ] In-app notifications for social and event activity
- [ ] Manual shared expenses with exact minor-unit splits
- [ ] Payment requests with explicit payer action and verified provider settlement (separate provider/compliance gate)
- [ ] Two-account end-to-end and authorization tests
- [x] Provider-neutral backend API contract and atomic transaction/outbox design
- [x] Domain validation rejects out-of-order state timestamps and inconsistent friendship block metadata
- [x] Shared-event domain visibility guard for organizers and accepted participants (server query/RLS still required)
- [x] Explicit organizer handoff to an accepted participant before organizer departure
- [x] Domain helper derives active event access only from accepted invitations; removed/left members are excluded (trusted query/RLS still required)
- [ ] Database-backed integration tests for concurrency, membership revocation, and outbox retries

**Exit gate:** Two independent accounts can collaborate across devices; private data is inaccessible to non-members; access revocation, export, deletion, and abuse controls are verified. No payment processing is implied.

## Phase 3B — LifeHub Family

**Goal:** A private household workspace for up to four separate accounts.

- [x] Define family roles, invitation lifecycle, four-member capacity, chores, and assigned shopping items
- [x] Add provider-neutral domain helpers and unit tests for family access, task completion, shopping assignments, invite expiry, member removal, and archive
- [x] Add provider-neutral PostgreSQL table proposal for family spaces, memberships, invitations, tasks, and shopping lists
- [x] Scope family shopping item list/creator/assignee/checker foreign keys to the same family
- [x] Family dashboard local prototype UI with interactive chores and shopping lists
- [ ] Integrate family spaces with authenticated accounts and persistent membership
- [ ] Transaction-safe seat limits, role changes, ownership transfer, and member removal
- [ ] Shared task/list notifications, audit history, and cross-device synchronization
- [ ] Two-to-four-account privacy, abuse, and concurrency tests

**Exit gate:** Four independent accounts can safely share a household space; outsiders and removed members cannot read or change family data.

## Phase 4 — Everyday life modules

**Goal:** Add coherent, connected tools rather than disconnected mini-apps.

- [x] Personal Shopping local-first MVP: item quantities, categories, search/status filters, purchase tracking, CSV export, and validated browser storage
- [ ] Reusable shopping templates and multiple named lists
- [ ] Connect personal Shopping and Family shopping through explicit list ownership and family membership
- [x] Habit definitions, weekly schedules, editable check-ins, history, current/best streaks, and weekly consistency stats (local-first; date handling uses local calendar dates)
- [ ] Cross-device habit synchronization and timezone-travel policy
- [x] Manual income and expense tracking (local-first Finance MVP: transactions, monthly budget, category breakdown, CSV export)
- [ ] Savings goals and extended financial summaries
- [x] Unified Overview reads live Planner, Finance, Shopping, and Habits data; includes combined recent-activity timeline
- [ ] Cross-module notifications, actionable shortcuts, and date-range insights

**Exit gate:** Each module has clear data ownership, useful empty states, validation, and automated tests. Shopping currently remains personal and device-local; Family shopping remains a separate local preview until authenticated family membership is implemented.

## Phase 5 — Documents and Life AI

**Goal:** Add advanced features without compromising user trust.

- [ ] Private document storage and access controls
- [ ] Searchable document metadata
- [ ] AI assistant with scoped, user-authorized context
- [ ] Read-only assistance before write-capable tools
- [ ] Confirmation screens for consequential actions
- [ ] Usage controls, cost limits, and transparent AI settings

**Exit gate:** Threat model, privacy review, permission tests, and clear user consent.

## Phase 6 — Public launch

- [ ] Cross-browser and mobile-device testing
- [ ] Accessibility audit
- [ ] Performance and load testing
- [ ] Security assessment and incident response plan
- [ ] Terms, privacy policy, and data retention disclosures
- [ ] Support process and public documentation
- [ ] Production monitoring and tested recovery procedures

## Product quality bar

Every release should meet these standards:
- No dead buttons or misleading claims.
- No fake financial or integration data presented as real.
- Clear loading, empty, success, and error states.
- Keyboard-accessible interactions and readable contrast.
- User data is private by default.
- Sensitive actions are reversible where practical and confirmed when necessary.
- Features are tested at the level appropriate to their risk.
