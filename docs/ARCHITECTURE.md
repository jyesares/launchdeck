# Architecture

## Current browser extension

A directly loadable Chrome Manifest V3 extension in `apps/browser-extension`. No bundler or runtime dependency for v0.1. `src/main.js` orchestrates Chrome APIs and DOM; `src/storage.js` stores compact configuration with a Sync-to-local fallback; `src/styles.css` owns the dashboard presentation.

After MVP validation, refactor into TypeScript modules and extract contracts only when needed. Prefer audited simplicity over empty monorepo packages.

## Data ownership

| Data | Authority | Cross-device |
| --- | --- | --- |
| Bookmarks | chrome.bookmarks | Browser sync if enabled |
| Top sites | chrome.topSites | Machine/browser-local |
| Pinned shortcuts | chrome.storage.sync | Best effort |
| Note and tasks | chrome.storage.sync | Best effort, quota limited |
| Custom searches | chrome.storage.sync | Best effort |
| Approved native actions | Optional native agent | Locally authorized, never sync grants |

Chrome Sync is not transactional, may be disabled and is quota limited. Current fallback to local storage does not automatically reconcile conflicts. Do not store secrets.

## Action model

Each search action includes an id, name, alias and an HTTP(S) URL template containing `%s`. `alias query` takes precedence over the selected default engine. Encode the query, validate protocols and require explicit submission. These actions do not alter Chrome's built-in search providers.

## Native integration (future)

A Rust Native Messaging host with a versioned JSON protocol, restricted extension origin, local allowlist, bounded execution, argument arrays, no general shell interpolation, low privileges and explicit confirmation of risky actions. No background HTTP server. OS-specific registration on Windows/macOS/Linux.
