# Storage v3

Approved direction: sync is the sole persistent source for synchronized data. Local storage remains device-specific only. No automatic backup, fallback, tombstones or trash retention. Offline detection is advisory, not proof of cloud synchronization. Reject mutations when navigator.onLine is false; retain unsaved editor text in memory and report failures. Never claim cloud acknowledgement from a successful storage API call.

Use independent record keys, compact collection prefixes, stable IDs and per-record operations. Ordering must not require rewriting unrelated records. Large records must be explicitly rejected or supported with a tested chunk protocol. Quota errors must be visible. Subscribe to storage changes; do not overwrite dirty editors. Export/import is explicit. No new dependencies or CI.

Alpha transition: owner has authorized dropping historical test data; do not silently clear unrelated browser storage. Use a separate v3 namespace; remove v2 keys only through an explicit reset or verified transition. Validate on real Chrome profiles before claiming cross-device conflict behavior.
