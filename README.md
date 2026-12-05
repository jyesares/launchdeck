# LaunchDeck

**Your browser. Your desktop. Your launchpad.**

LaunchDeck is an open-source, local-first new-tab dashboard and universal action launcher.

> **Status:** early browser MVP. The optional native agent and macOS support are planned, not implemented. No CI/CD is configured.

## Features (browser MVP)

- Chrome new-tab page replacement (Manifest V3)
- Native Chrome bookmarks and frequently visited pages
- Pinned sites
- Quick notes and tasks
- Custom URL-template search actions with short aliases (e.g. `ado 12345`)
- Chrome Sync when available, with local storage fallback

## Install from source

1. Clone: `git clone https://github.com/jyesares/launchdeck.git`
2. In Chrome open `chrome://extensions` and enable **Developer mode**.
3. Choose **Load unpacked** and select `apps/browser-extension`.
4. Open a new tab.

No executables, package installs or build steps required for the initial version.

## Opera (experimental)

Opera restricts third-party new-tab overrides. Prepare a separate extension folder using Node.js (no npm dependencies):

```sh
node scripts/prepare-browser.mjs opera
```

Remove or disable the Chrome variant in Opera, open `opera://extensions`, enable developer mode and load `dist/opera`. The background worker attempts to redirect newly created internal start-page tabs. It requires the additional `tabs` permission. If Opera hides the internal URL or blocks redirection, click the LaunchDeck toolbar icon to open the dashboard instead. This workaround is not yet verified in Opera. A separate unpacked extension ID may mean separate storage.

## Project docs

- [Product](docs/PRODUCT.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Security](docs/SECURITY.md)
- [Roadmap](docs/ROADMAP.md)
- [Manual tests](docs/TESTING.md)
- [Contributing](CONTRIBUTING.md)

MIT licensed.
