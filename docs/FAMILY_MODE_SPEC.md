# LifeHub Family — Product and Technical Specification

**Status:** Approved product direction / provider-neutral design. Not a deployed family feature.

## Product goal
A private shared household space where up to four individual accounts coordinate chores, errands, shopping, and family routines. Each person keeps a separate account; family data is shared only with accepted members.

## Core experience
- A parent/organizer creates a family space and invites up to three additional accounts.
- Invitees must explicitly accept. Pending invitations do not grant access to family tasks or shopping data.
- The family home shows assigned tasks, upcoming due dates, shopping items, and a simple activity feed.
- A parent can assign a task to a specific family member, set a due date, and optionally add notes.
- The assigned member can mark the task complete; the creator/assignee can reopen it if needed.
- Family shopping lists are shared. Items can have quantity, note, and an optional assigned shopper. Only the assignee can mark an assigned item purchased; unassigned items can be checked by any accepted member.
- Every change records who performed it and when.

## Roles and permissions
- **Parent:** create/manage the family, invite members, assign/reassign tasks, manage family lists, and review activity.
- **Member:** view shared family content, complete assigned tasks, add shopping items, and check off unassigned items or items assigned to them.
- Parent role is an application permission, not a claim about legal guardianship. Role changes require an explicit owner action and audit record.
- Initial release cap: four accepted accounts total, including the creator. Capacity must be enforced transactionally in the database, not just in the UI.
- Members can leave; the owner must transfer ownership or archive the family before leaving. Removed members lose access immediately.\n- Invitations expire after seven days; expired invitations grant no access and require a fresh invitation.

## Data ownership and privacy
- Personal tasks remain private unless explicitly shared into the family space.
- Family tasks and lists belong to the family, not to one member's private planner.
- A friend relationship does not automatically grant family access.
- Do not expose family membership, child/member activity, or shopping history to non-members.
- Avoid public invite URLs by default; use expiring, revocable, single-use invitations.
- Every read/write is authorized server-side. UI visibility and client helpers are not security controls.
- Preserve an audit trail for invites, role changes, assignment changes, completion, removal, and ownership transfer.

## Data model proposal
- family_spaces: id, name, owner_id, member_limit, status, created_at, updated_at.
- family_members: family_id, user_id, role, status, joined_at, left_at; unique family/user.
- family_invitations: id, family_id, inviter_id, invitee_id, role, status, expires_at, created_at, updated_at.
- family_tasks: id, family_id, created_by, assigned_to, title, description, due_date, status, completed_by, completed_at, created_at, updated_at.
- family_shopping_lists: id, family_id, title, created_by, archived_at, created_at, updated_at.
- family_shopping_items: id, list_id, created_by, assigned_to nullable, name, quantity, note, status, checked_by, checked_at, created_at, updated_at.
- family_activity: id, family_id, actor_id, action, resource_type, resource_id, created_at, minimal metadata.

## Integration with existing LifeHub
- Family tasks appear in a dedicated Family view and may be optionally added to a member's personal Planner as a linked reference. Completing one must update the canonical family task, not create conflicting copies.
- Shopping remains a shared family list with assignees; do not duplicate separate private lists for each member.
- Friends and Family remain separate relationship types. A person may be a friend without being family, and a family member need not be a friend.
- Overview can show only the signed-in member's assigned family tasks and shared shopping progress, after authentication/sync exists.

## Release stages
1. Local prototype: family dashboard and flows using mock/local state, clearly labeled as device-local.
2. Identity/database: real accounts, invitations, persistent family membership, and server-side authorization.
3. Collaboration: live task/list updates, notifications, audit history, and multi-device support.
4. Quality gate: two-to-four independent accounts, invite expiry/revocation, concurrent seat-limit tests, role changes, removal, owner transfer/archive, and privacy/RLS tests.

## Acceptance criteria
- Exactly one family owner at a time; no orphaned active family.
- Maximum four accepted members including owner, with race-safe enforcement.
- Pending invitees and outsiders cannot read family content.
- Assigned member can complete their task; unauthorized non-members cannot mutate it.
- A removed/left member loses access on the next request.
- Shopping assignments and completion actor are visible to accepted members.
- All actions have deterministic actor/timestamp audit data.
- No fake notifications or real-time sync claims before backend implementation.

## Domain helper boundary
The provider-neutral helpers in `lib/family-utils.mjs` validate proposed state transitions and support deterministic unit tests. They are not a security boundary: callers must obtain current membership from the server, and the database transaction must re-check accepted membership, owner role, invitation expiry, and the four-seat limit under concurrency. The current helper layer does not implement ownership transfer, live synchronization, notifications, or persistent access revocation.
