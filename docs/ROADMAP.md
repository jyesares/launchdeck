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
| 7 | Optional Windows agent and external application links | Merged; native experiment subsequently retired |
| 7.1 | Web prompt actions, bookmark explorer and fixed desktops | Merged |
| 8 | Cross-platform sync and native-agent retirement | Merged |
| 9 | Dynamic desktops, widget architecture, UX/UI and accessibility | Paused for 9.A |
| 9.A | Storage & Sync audit, capacity, recovery and diagnostics | In progress |
| 9.1 | Internationalization (i18n) and language preferences | Planned |
| 10 | Public distribution | Planned |

## Phase 7 closure

Owner confirmed 29 passing local JavaScript tests. Windows agent distribution remains blocked by unresolved antivirus behavior; installer, signing and clean-machine security validation are outstanding. No public binary release is authorized. Historical details: [archived Windows experiment](https://github.com/jyesares/launchdeck/tree/archive/native-agent-experiment).

## Phase 7.1

- Validate user-configured web prompt URL templates, including ChatGPT, without provider-specific dependencies or credentials.
- Explore native browser bookmark folders with breadcrumbs, search, keyboard navigation and compact grid/list views.
- Introduce two fixed desktops: Home (links and bookmarks) and Workspace (notes and tasks), with the universal launcher shared across both.
- Preserve the no-global-scroll desktop layout.
- Validate locally in Opera before merge.

Owner confirmed all 37 JavaScript tests and manual Opera validation. ChatGPT prompt prefill is accepted without automatic submission. Web actions support opt-in generic suggestions and comma-separated aliases. Protocol aliases remain single-valued. Specialized bookmark keyboard navigation remains UX backlog.

## Phase 8 validation

Owner has corporate Windows and macOS machines available. Validate Chrome bookmark and extension sync and stable extension identity subject to organizational policies; do not bypass restrictions.

Alpha v0.1.0-alpha.1 published manually with 37 passing tests. Corporate Windows Chrome installation passed all nine checks. Owner observed Windows-to-macOS sync of notes, tasks, pinned shortcuts and web actions. Native bookmarks synchronized after enabling Chrome account sync and saving local Windows bookmarks to the account. Browser-owned bookmarks remain independent of extension storage quota by design. Owner confirmed all five final checks: reverse-direction note, task and bookmark changes, widget layout synchronization and identical extension IDs. Cross-platform sync validation is complete; Native agent development is cancelled; the Windows experiment is archived. See CROSS-PLATFORM.md.

Owner confirmed 33/33 JavaScript regression tests and Opera URI manager validation after native-agent retirement.

## Phase 9 workspace concept

Dynamic named desktops: create, rename, reorder and delete pages; move widgets between pages; allow all widgets on one page or distribute them across multiple pages. Preserve existing Home and Workspace layouts and content on migration. Introduce a widget registry for future widget types, keep the launcher shared, and preserve compact desktop layout. Improve accessibility, icons and visual polish.

Owner confirmed all 12 dynamic desktop manual checks in Opera, including migration, create/rename/reorder/delete, widget moves, resize, detach and re-add without data loss, cancel, persistence and shared launcher. Owner also confirmed 41/41 automated tests passing via npm test.

### Quick Access consolidation

Replace the three link widgets with a single Quick Access widget. Keep the universal launcher as the only search input. Preserve pinned records and browser-owned bookmarks; frequent sites remain browser-derived. Migrate legacy placements deterministically to the first visible link widget's desktop (or first assigned if all are hidden), preserving unrelated widgets and desktops. Do not automatically assign Quick Access if all three old widgets were detached. Add inline folder navigation, grid/list views, folder shortcuts and launcher folder results. Validate migration, keyboard navigation, storage and cross-device behavior before removing legacy UI. Native bookmark mutations must be explicit; pin ordering must not silently reorder browser bookmarks.

## Phase 9.A Storage & Sync

Measure current bytes and keys before changing the format. Preserve existing data, local recovery and zero infrastructure. Validate self-write notifications, independent edits, offline reconnect, quota limits and deletion growth. Add storage diagnostics and backup/export before migration. No automatic purge or tombstone expiry until a bounded policy and its offline limitations are documented and tested. Resume UX/UI after validation. Owner confirmed 79 automated tests and seven Opera persistence checks before this audit; Chrome self-write notification regression remains under validation.

## Phase 9.1 internationalization

- Implement local translation catalogs with English fallback and Spanish as the second supported language.
- Default to the browser language when supported; provide an explicit language selector in general settings.
- Apply language changes immediately without reloading or losing unsaved input; synchronize the explicit preference using existing extension storage.
- Translate core UI, dialogs, validation messages, accessibility labels, empty states and built-in widgets; provide a translation contract for contributed widgets and update the widget generator.
- Preserve user-authored names, aliases, notes, tasks, bookmarks and URLs. Use locale-aware formatting for dates, times and pluralization.
- Keep browser manifest/store localization separate from runtime language selection. No external translation services, new dependencies or CI/CD.
- Test locale resolution, fallback, missing keys, persistence and switching; manually validate both languages in Opera and Chrome before public distribution.

## Remaining cross-cutting work

TypeScript migration, bookmark/tab search and saved sessions, optional omnibox keyword, import/export, storage conflict handling, Linux/Firefox feasibility, security review and manual release artifacts remain backlog items.
