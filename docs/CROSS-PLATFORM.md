# Cross-platform preview

Build locally with `node scripts/package-browser.mjs`. Extract the Chrome ZIP into a permanent directory and load it using chrome://extensions. Use the same ZIP on Windows and macOS. No Node or Git is required on the destination machines. Corporate policy must permit developer mode and account sync.

The Chrome manifest contains a fixed public development key. Opera retains its existing identity. The development identity is not a guarantee of future store identity.

## Configure Chrome synchronization

On both devices, sign in with the same permitted Google account and enable bookmark and extension-data synchronization where available. In chrome://settings/syncSetup review account/sync settings; if existing Windows bookmarks are stored only on the device, use Chrome's option to save them to the account. Verify the tree in chrome://bookmarks/ before diagnosing LaunchDeck. Chrome UI labels may vary by version. Review chrome://policy/ if settings are managed; never bypass corporate restrictions.

Bookmarks and folders are browser-owned and do not consume LaunchDeck's extension sync quota. LaunchDeck separately synchronizes notes, tasks, pinned shortcuts, web actions and layout through chrome.storage.sync. The same extension ID is required, and sync is best effort. Protocol apps remain local.

Download the [alpha preview](https://github.com/jyesares/launchdeck/releases/tag/v0.1.0-alpha.1) for manual installation. Maintainers can publish preview builds with node scripts/release.mjs --version 0.1.0-alpha.1 using authenticated GitHub CLI, without CI/CD.

## Existing installations

Do not uninstall an existing extension before exporting its data. From its dashboard DevTools console, export a JSON backup:

```js
const {loadState}=await import('./src/storage.js');
const {state}=await loadState();
const a=document.createElement('a');
a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));
a.download='launchdeck-backup.json';a.click();
```

This contains potentially sensitive notes and URLs. Keep it private. Import only into an empty destination profile after checking sync and verifying the backup:

```js
const input=document.createElement('input');input.type='file';input.accept='.json';
input.onchange=async()=>{const {saveState}=await import('./src/storage.js');console.log(await saveState(JSON.parse(await input.files[0].text())));location.reload();};input.click();
```

Import replaces the synced dashboard state; do not use on a populated destination. Protocol apps are not included. Browser bookmarks use Chrome's own export/import and sync.

## Validation

Check the same extension ID on both devices, bookmarks and folder structure, then create a disposable note and action on Windows and verify on macOS after reopening the dashboard. Repeat in reverse. Avoid simultaneous editing until conflict handling is implemented. No native binary is included or required.

## Preview validation results

Owner confirmed both ZIP archives generated locally and all seven Opera installation checks passed, including persistence of notes and tasks after closing and reopening the browser. Owner confirmed release v0.1.0-alpha.1 published with 37 passing tests and both browser ZIPs. All nine corporate Windows Chrome checks passed. On corporate macOS Chrome, notes, tasks, pinned shortcuts and web actions from Windows were observed working. Native bookmarks synchronized after enabling Chrome account sync on both devices and saving existing Windows bookmarks to the account. Owner subsequently confirmed macOS-to-Windows note creation, task modification and bookmark creation, widget layout synchronization and identical extension IDs. Bidirectional synchronization is validated for the tested scenarios; Native agent development is retired; the Windows experiment is archived.
