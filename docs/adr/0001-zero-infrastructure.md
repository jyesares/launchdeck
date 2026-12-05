# ADR-0001: Zero-required-infrastructure architecture

Date: 2026-12-05
Status: Accepted

LaunchDeck should be useful from source without registration, hosting or downloading executables. Use Chrome browser APIs as authoritative data sources, Sync/local storage for small settings and an optional future native agent.

Consequences: Sync quota and account settings limit cross-device behavior; top sites remain browser-specific. Hosted sync, AI services, native command execution and CI/CD are not MVP requirements.
