# Widget development

Run `npm run create:widget -- countdown` to scaffold a packaged widget, register its static import, and create a contract test. No dependencies or CI required.

A widget exports a default definition with id, label, width (1–3), version, legacy (false for new widgets), and mount(root). Mount creates exactly one element with data-widget matching id. Use DOM APIs for user data. Optional initialize(context) runs once after core state is loaded. Widgets remain mounted while desktops switch; do not assume hiding unmounts them.

The current context exposes shared state and persistence for built-ins; this is trusted bundled code, not a sandbox or third-party permission boundary. New widgets receive only root and storage in initialize(context). Use storage.get(defaultValue), await storage.set(JSON-compatible value), or await storage.clear(). Values are namespaced by widget ID, copied on read/write, limited to 16 KiB serialized per widget, and use the existing shared sync quota and local backup. Removing a widget from a desktop retains its data. This is API isolation, not a security sandbox. Styles are optional; styles:true loads the packaged styles.css automatically. Scope selectors to the widget's data-widget attribute. Existing link controllers still use the shared link service.

New widgets are available in Customize, not automatically assigned to existing desktops. Currently each type has one instance. Multiple instances and lifecycle cleanup are future work.

Run npm test and npm run prepare:opera, then reload the extension and add the widget through Customize.

The owner confirmed existing widgets function in Opera after controller extraction. Baseline: 44 automated tests passed. The owner generated Countdown and confirmed in Opera that it was not automatically placed and could be added to a desktop. The owner confirmed 45/45 tests and successful move, resize and persistence checks.

After removing the temporary Countdown scaffold, the owner confirmed all 47 repository tests passed, including widget data isolation, sync encoding and size limits. Browser-level widget data persistence has not yet been exercised.
