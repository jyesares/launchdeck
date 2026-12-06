# Roadmap

CI/CD remains intentionally out of scope.

| Phase | Scope | Status |
| --- | --- | --- |
| 1 | Dashboard foundation | Merged |
| 2 | Opera compatibility | Merged |
| 3 | Universal launcher | Merged |
| 4 | Action builder | Merged |
| 5 | Storage v2 | Merged |
| 6 | Widget customization | Merged |
| 7 | Optional Windows agent and external application links | Functional block complete; distribution blocked |
| 7.1 | Web prompt actions, bookmark explorer and fixed desktops | Merged |
| 8 | Cross-platform sync and macOS agent | In progress |
| 9 | UX/UI, accessibility and performance | Planned |
| 10 | Public distribution | Planned |

## Phase 7 closure

Owner confirmed 29 passing local JavaScript tests. Windows agent distribution remains blocked by unresolved antivirus behavior; installer, signing and clean-machine security validation are outstanding. No public binary release is authorized. See NATIVE-WINDOWS.md.

## Phase 7.1

- Validate user-configured web prompt URL templates, including ChatGPT, without provider-specific dependencies or credentials.
- Explore native browser bookmark folders with breadcrumbs, search, keyboard navigation and compact grid/list views.
- Introduce two fixed desktops: Home (links and bookmarks) and Workspace (notes and tasks), with the universal launcher shared across both.
- Preserve the no-global-scroll desktop layout.
- Validate locally in Opera before merge.

Owner confirmed all 37 JavaScript tests and manual Opera validation. ChatGPT prompt prefill is accepted without automatic submission. Web actions support opt-in generic suggestions and comma-separated aliases. Native and protocol aliases remain single-valued. Specialized bookmark keyboard navigation remains UX backlog.

## Phase 8 validation

Owner has corporate Windows and macOS machines available. Validate Chrome bookmark and extension sync, stable extension identity, and native messaging subject to organizational policies; do not bypass restrictions.

Alpha v0.1.0-alpha.1 published manually with 37 passing tests. Corporate Windows Chrome installation passed all nine checks. Owner observed Windows-to-macOS sync of notes, tasks, pinned shortcuts and web actions. Native bookmarks synchronized after enabling Chrome account sync and saving local Windows bookmarks to the account. Browser-owned bookmarks remain independent of extension storage quota by design. Owner confirmed all five final checks: reverse-direction note, task and bookmark changes, widget layout synchronization and identical extension IDs. Cross-platform sync validation is complete; macOS native agent remains pending. See CROSS-PLATFORM.md.

## Phase 9 workspace concept

Explore user-defined desktops with named pages, movable widgets, a persistent universal launcher, and compact keyboard-accessible navigation. Extend the initial two fixed desktops into configurable pages only after migration and UX are validated.

## Remaining cross-cutting work

TypeScript migration, bookmark/tab search and saved sessions, optional omnibox keyword, import/export, storage conflict handling, Linux/Firefox feasibility, security review and manual release artifacts remain backlog items.
