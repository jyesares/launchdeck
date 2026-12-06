# Product vision and scope

**Mission:** Make the new tab the fastest route to finding a website, taking a note, completing a small task or launching a chosen action.

## Principles

- Local-first; no servers, accounts or subscriptions required.
- Chrome bookmarks remain the browser's own data.
- Keyboard-friendly, visually simple and compact.
- Privacy by design; no analytics or remote scripts.
- Browser-only product; approved external URI actions without an agent.
- **No CI/CD** until expressly requested.

## Browser MVP acceptance criteria

- New tab displays without a backend.
- Pinned links can be added, opened and removed.
- Browser bookmarks and most visited pages display without a duplicate bookmark store.
- Notes and tasks persist between tabs.
- Custom HTTP(S) URL search templates using `%s` and aliases can be created, edited and deleted.
- Query execution requires an explicit submit.
- Missing permissions or unavailable sync degrade gracefully.

## Future

Sortable widgets, keyboard palette, URL-action detection rules, tab sessions, read-later, import/export settings, versioned synchronization, dynamic named desktops and extensible widget registry.

## Non-goals for MVP

Arbitrary shell commands, mandatory installer, AI, telemetry, hosted sync, GitHub Actions.
