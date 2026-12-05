# Security and privacy

The browser extension requires only `bookmarks`, `topSites` and `storage` permissions. It has no content scripts, tracking, remote scripts or server requirements. User input is rendered as text, never HTML. URL actions must use HTTP(S) and encode substitutions. Links are opened only by user action.

Do not store passwords, tokens or confidential information in Chrome Sync, which is not an encrypted secrets vault. Sync availability depends on Chrome account policy and quotas.

**Future native host (not implemented):** Register only trusted extension IDs; use Native Messaging, not a local open HTTP port; restrict execution to explicit locally approved actions, validate executable paths and parameters, avoid arbitrary shell injection, never sync local execution grants, and document executable verification and OS permission behavior.

Please report security issues privately to the maintainer rather than posting exploit details publicly.
