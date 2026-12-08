# LaunchDeck UI

Shared, dependency-free UI components live in `apps/browser-extension/src/ui/`. Widgets import from `../../ui/index.mjs`. Keep business logic and persistence inside widget services.

## View selector

`createViewSelector({value: 'grid', onChange: mode => render(mode)})` returns a DOM element. `setViewSelector(element, value)` updates the active state without firing the callback. Styles are currently loaded by the shared stylesheet. Library and Notes use this component. Use accessible labels and shared styles rather than duplicating controls.

Extract additional components as real use cases arise. No external framework or runtime downloads.
