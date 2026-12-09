# Storage v2

Records use independent keys with Unicode-safe JSON chunks and paged order metadata. Local snapshot is written before sync; pending local data takes precedence on reload. Sync writes only changed keys, then removes obsolete keys. Legacy sync key is removed after successful migration; legacy local data is retained. Quota preflight includes unrelated keys and the legacy key. If total quota or write rate is exceeded, the complete state remains local until a later successful save. No new permissions. Sync is best effort, not transactional across devices; concurrent tab/device edits remain last-writer-wins and partial remote delivery may temporarily require the local backup. No CI/CD.

## Phase 9 persistence regression validation

Opera manual validation passed on the corrected startup implementation: page reload, new tab, browser restart, extension reload, extension update, independent edits across tabs, and permanent deletion. The original data-loss cause remains unconfirmed. Automatic trash expiry remains disabled pending cross-device conflict tests and a bounded deletion-marker strategy. Startup without sync metadata must not publish default state; explicit legacy migration remains supported. Previous local recovery snapshots are retained when the loaded state changes.

## Phase 9.A measured baseline

Owner confirmed 80/80 tests passing and ran `npm run audit:storage`. Baseline: 826 bytes, 5 keys. At 100 records: empty notes 27,654 bytes / 106 keys; trashed notes 28,554 / 106; tasks 21,454 / 106; purged notes 14,226 / 105 (13,400 marker bytes). At 500 purged notes: 67,826 bytes / 505 keys. These are synthetic encoded-state measurements, not live browser quota readings. Permanent deletion markers cost 134 bytes and one key each; indefinite retention is unsustainable. Compact representation alone cannot solve unbounded deletion history. Preserve automatic purge disabled until offline conflict policy is defined.
