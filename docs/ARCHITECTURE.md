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

### Decision: browser-owned bookmarks

Native bookmarks and folder hierarchy remain owned by the browser. LaunchDeck reads them through chrome.bookmarks; it does not replicate the tree into extension storage or implement bookmark synchronization. This avoids duplication, independent conflict resolution and quota consumption, and preserves bookmarks after extension removal. Pinned shortcuts are separate LaunchDeck records and do consume extension quota.

Chrome's native bookmark account sync and extension chrome.storage.sync are separate logical data domains. The latter is scoped to the extension identity and has a total quota of 102400 bytes, 8192 bytes per item and 512 items. Native bookmarks do not count toward those limits. Widget layout is also synced; protocol apps and native grants are local. Local backup is not cloud sync.

Same-account Chrome on Windows and macOS is supported by observed manual validation. Bookmark account sync must be enabled and existing local bookmarks may need to be saved to the account. Cross-browser synchronization is not guaranteed. No LaunchDeck server is required. Reverse-direction note, task and bookmark changes, widget layout sync and matching extension IDs have been manually validated. Concurrent edit conflict handling remains outstanding.


### Cross-device synchronization

```mermaid
flowchart TB
  subgraph W["Chrome · Windows"]
    WB["Native bookmarks and folders"]
    WD["LaunchDeck: notes, tasks, pinned, actions, layout"]
    WL["Local backup and device-specific approvals"]
  end
  subgraph G["Google account synchronization"]
    B["Browser bookmark data"]
    D["Extension data · 100 KiB quota"]
  end
  subgraph M["Chrome · macOS"]
    MB["Native bookmarks and folders"]
    MD["LaunchDeck: notes, tasks, pinned, actions, layout"]
    ML["Local backup and device-specific approvals"]
  end
  WB <-->|Browser sync| B
  B <-->|Browser sync| MB
  WD <-->|storage.sync| D
  D <-->|storage.sync| MD
  WD -->|Local backup| WL
  MD -->|Local backup| ML
  classDef browser fill:#e1f3e7,stroke:#27834c,color:#163b24
  classDef extension fill:#e1edff,stroke:#3978c6,color:#17365d
  classDef local fill:#eeeeee,stroke:#888,color:#333
  class WB,B,MB browser
  class WD,D,MD extension
  class WL,ML local
```

Arrows represent intended synchronization capabilities, not proof of every direction having been tested. Local approvals are not transferred between devices.

### Dashboard data access

```mermaid
flowchart LR
  UI["LaunchDeck dashboard and launcher"]
  UI -->|Read| B["chrome.bookmarks"]
  UI -->|Read| T["chrome.topSites"]
  UI <-->|Own data| S["chrome.storage.sync"]
  UI <-->|Backup and local settings| L["chrome.storage.local"]
  UI -->|Optional approved actions| N["Native Messaging agent"]
  B --- Q["Browser-owned · outside extension quota"]
  S --- E["Extension-owned · quota limited"]
```

## Action model

Each search action includes an id, name, alias and an HTTP(S) URL template containing `%s`. `alias query` takes precedence over the selected default engine. Encode the query, validate protocols and require explicit submission. These actions do not alter Chrome's built-in search providers.

## Native integration

A Rust Native Messaging host with a versioned JSON protocol, restricted extension origin, local allowlist, bounded execution, argument arrays, no general shell interpolation, low privileges and explicit confirmation of risky actions. No background HTTP server. OS-specific registration on Windows/macOS/Linux.
