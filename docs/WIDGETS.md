# Widget development

Run `npm run create:widget -- countdown` to scaffold a packaged widget, register its static import, and create a contract test. No dependencies or CI required.

A widget exports a default definition with id, label, width (1–3), version, legacy (false for new widgets), and mount(root). Mount creates exactly one element with data-widget matching id. Use DOM APIs for user data. Optional initialize(context) runs once after core state is loaded. Widgets remain mounted while desktops switch; do not assume hiding unmounts them.

The current context exposes shared state and persistence for built-ins; this is trusted bundled code, not a sandbox or third-party permission boundary. New widgets should avoid modifying shared state until a dedicated widget storage API exists. Styles are optional; styles:true loads the packaged styles.css automatically. Scope selectors to the widget's data-widget attribute. Existing link controllers still use the shared link service.

New widgets are available in Customize, not automatically assigned to existing desktops. Currently each type has one instance. Multiple instances, per-widget configuration storage and lifecycle cleanup are future work.

Run npm test and npm run prepare:opera, then reload the extension and add the widget through Customize.

The owner confirmed existing widgets function in Opera after controller extraction. Baseline: 44 automated tests passed. The owner generated Countdown and confirmed in Opera that it was not automatically placed and could be added to a desktop. The final test rerun after adapting the catalog assertion, and move/resize/reload checks, remain unconfirmed.
