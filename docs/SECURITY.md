# Security and privacy

The browser extension requires only `bookmarks`, `topSites` and `storage` permissions. It has no content scripts, tracking, remote scripts or server requirements. User input is rendered as text, never HTML. URL actions must use HTTP(S) and encode substitutions. Links are opened only by user action.

Do not store passwords, tokens or confidential information in Chrome Sync, which is not an encrypted secrets vault. Sync availability depends on Chrome account policy and quotas.

External URI actions require explicit local approval and route validation. Native Messaging and arbitrary shell execution are outside the active product. Opera additionally requires tabs permission for its new-tab workaround.

Please report security issues privately to the maintainer rather than posting exploit details publicly.
