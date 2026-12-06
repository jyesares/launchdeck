# LaunchDeck

**Your browser. Your desktop. Your launchpad.**

Open-source, local-first new-tab dashboard and universal action launcher.

## Choose your installation

| Component | Required? | Purpose |
| --- | --- | --- |
| Browser extension | Yes | Dashboard, widgets, bookmarks, notes, tasks and web actions |
| Native Agent | No | Optional local application launching on Windows (experimental) |

The extension works independently. You do not need Rust, a native executable, administrator privileges or a local server to use its browser features.

## Install the browser extension

Download the [browser preview release](https://github.com/jyesares/launchdeck/releases), extract the appropriate ZIP into a permanent folder and load it unpacked in developer mode. No development tools are required on the destination machine. See [cross-platform setup](docs/CROSS-PLATFORM.md).

For development, clone: `git clone https://github.com/jyesares/launchdeck.git`.

For Chrome, open chrome://extensions, enable Developer mode, and load unpacked from apps/browser-extension. For Opera, run:

```sh
node scripts/prepare-browser.mjs opera
```

Open opera://extensions, enable Developer mode and load dist/opera. Disable other LaunchDeck variants to avoid duplicate behavior. Opera uses a tabs permission and a background worker to redirect new tabs; the toolbar icon is a fallback. The workaround has been validated manually during development.

Features include pinned sites, bookmarks, frequently visited pages, notes, tasks, customizable widget layout, URL-template actions, universal launcher and best-effort sync with local backup.

## Data and synchronization

LaunchDeck reads native browser bookmarks and folders without duplicating them. Chrome manages their account synchronization independently of the extension's 100 KiB sync quota. LaunchDeck uses extension storage for pinned shortcuts, notes, tasks, web actions and widget layout, with local backup on sync failure. Native application approvals and protocol apps remain local. Chrome-to-Chrome synchronization has been observed on Windows and macOS; cross-browser sync is not guaranteed. See [architecture](docs/ARCHITECTURE.md) and [setup](docs/CROSS-PLATFORM.md).

## Optional: LaunchDeck Native Agent

The Windows agent is experimental and requires separate installation and explicit browser permission. It communicates through Native Messaging, not HTTP. Windows Start Menu applications can be discovered and explicitly approved locally. Public native binary distribution remains blocked pending antivirus and security validation.

See [Windows agent installation, testing and removal](docs/NATIVE-WINDOWS.md).

### URI actions versus native actions

The extension supports HTTP(S) actions and explicitly approved, validated external application URI actions without an agent. The agent is for approved local actions that cannot be expressed as supported browser URLs. It is not required for normal web navigation.

## Project docs

- [Product](docs/PRODUCT.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Security](docs/SECURITY.md)
- [Roadmap](docs/ROADMAP.md)
- [Manual tests](docs/TESTING.md)
- [Contributing](CONTRIBUTING.md)

No CI/CD is configured. MIT licensed.
