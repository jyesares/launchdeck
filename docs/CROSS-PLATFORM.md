# Cross-platform preview

Build locally with `node scripts/package-browser.mjs`. Extract the Chrome ZIP into a permanent directory and load it using chrome://extensions. Use the same ZIP on Windows and macOS. No Node or Git is required on the destination machines. Corporate policy must permit developer mode and account sync.

The Chrome manifest contains a fixed public development key. Opera retains its existing identity. The development identity is not a guarantee of future store identity.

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

Import replaces the synced dashboard state; do not use on a populated destination. Native grants and protocol apps are not included. Browser bookmarks use Chrome's own export/import and sync.

## Validation

Check the same extension ID on both devices, bookmarks and folder structure, then create a disposable note and action on Windows and verify on macOS after reopening the dashboard. Repeat in reverse. Avoid simultaneous editing until conflict handling is implemented. No native binary is included.

## Preview validation results

Owner confirmed both ZIP archives generated locally and all seven Opera installation checks passed, including persistence of notes and tasks after closing and reopening the browser. Chrome cross-device validation remains pending.
