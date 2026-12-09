# Storage v2

Records use independent keys with Unicode-safe JSON chunks and paged order metadata. Local snapshot is written before sync; pending local data takes precedence on reload. Sync writes only changed keys, then removes obsolete keys. Legacy sync key is removed after successful migration; legacy local data is retained. Quota preflight includes unrelated keys and the legacy key. If total quota or write rate is exceeded, the complete state remains local until a later successful save. No new permissions. Sync is best effort, not transactional across devices; concurrent tab/device edits remain last-writer-wins and partial remote delivery may temporarily require the local backup. No CI/CD.

## Phase 9 persistence regression validation

Opera manual validation passed on the corrected startup implementation: page reload, new tab, browser restart, extension reload, extension update, independent edits across tabs, and permanent deletion. The original data-loss cause remains unconfirmed. Automatic trash expiry remains disabled pending cross-device conflict tests and a bounded deletion-marker strategy. Startup without sync metadata must not publish default state; explicit legacy migration remains supported. Previous local recovery snapshots are retained when the loaded state changes.
