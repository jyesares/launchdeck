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

Clone: `git clone https://github.com/jyesares/launchdeck.git`.

For Chrome, open chrome://extensions, enable Developer mode, and load unpacked from apps/browser-extension. For Opera, run:

```sh
node scripts/prepare-browser.mjs opera
```

Open opera://extensions, enable Developer mode and load dist/opera. Disable other LaunchDeck variants to avoid duplicate behavior. Opera uses a tabs permission and a background worker to redirect new tabs; the toolbar icon is a fallback. The workaround has been validated manually during development.

Features include pinned sites, bookmarks, frequently visited pages, notes, tasks, customizable widget layout, URL-template actions, universal launcher and best-effort sync with local backup.

## Optional: LaunchDeck Native Agent

The Windows agent is experimental and requires separate installation and explicit browser permission. It communicates through Native Messaging, not HTTP. The initial allowlist contains Calculator, Notepad and File Explorer only. Custom applications, files and folders are planned, not yet implemented.

See [Windows agent installation, testing and removal](docs/NATIVE-WINDOWS.md).

### URI actions versus native actions

The extension currently supports HTTP(S) actions. Browsers can also hand certain registered URI schemes to installed applications without an agent; support for those schemes in LaunchDeck is planned and must be restricted and validated. The agent is for approved local actions that cannot be expressed as supported browser URLs. It is not required for normal web navigation.

## Project docs

- [Product](docs/PRODUCT.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Security](docs/SECURITY.md)
- [Roadmap](docs/ROADMAP.md)
- [Manual tests](docs/TESTING.md)
- [Contributing](CONTRIBUTING.md)

No CI/CD is configured. MIT licensed.
