# Manual acceptance checks

No CI/CD workflow or automated browser test runner is configured.

1. Load `apps/browser-extension` using Chrome's **Load unpacked** and open a new tab.
2. Add and remove a pinned site; confirm persistence in a fresh new tab.
3. Enter a note, create/toggle/delete a task and confirm persistence.
4. Confirm Chrome bookmarks appear and the filter works.
5. Confirm most visited sites appear (or show a graceful empty state).
6. Add a custom search action with `https://www.google.com/search?q=%s`, alias `g`, and submit `g hello world`.
7. Verify malformed URLs, invalid aliases and duplicate aliases are rejected.
8. Check keyboard focus, escape in dialogs, and responsive layout.
9. Verify extension still works with Chrome Sync disabled; check storage status.
10. If using a second computer, confirm best-effort sync without storing secrets.

A browser-level verification is still required before describing this implementation as fully tested.

## Direct pinning

- Pin a frequently visited site and a bookmark using their pin buttons; confirm both appear in Pinned.
- Unpin from any section and confirm all matching indicators update.
- Attempt to add the same URL manually; verify duplicate rejection.
- Reload the dashboard and verify persistence.

## Compact dashboard and notes

- Verify desktop layout at 1366x768 and 1920x1080; long lists scroll within widgets.
- Create two notes, edit titles and contents, switch, reload, delete one, and verify the other remains.
- Upgrade from a saved legacy note and verify its text survives.
- Toggle tasks with mouse and keyboard; check completion state and deletion.
- Test local fallback after a sync quota failure.

## Universal launcher

- Type a bookmark name, pinned site, URL or alias; verify suggestions and explicit execution.
- Configure a search with pattern `number`; type `12345` and verify the suggestion. `ticket` matches ABC-123.
- Verify arrow keys, Enter, Ctrl+Enter, Escape and alias Tab completion.
- Verify invalid protocols and credential-bearing URLs are not opened.

- Verify Tab completes partial aliases and selected bookmark URLs without opening them; Shift+Tab and Tab without completion retain focus navigation.

## Action builder

- Manage actions → Create from URL. Paste https://dev.azure.com/org/project/_workitems/edit/12345 and select 12345. Verify preview and editable name, alias, pattern and template on the next screen.
- Select a query value manually, including an encoded value. Verify only the selected occurrence is replaced.
- Reject credentials, non-HTTP(S) URLs, hostname selections and partial percent escapes. Editing the example invalidates the preview.
- Cancel at either step; no action should be saved. Existing manual editor remains available.
- Run `node --test tests/action-builder.test.mjs` locally.

## Storage v2

- Before upgrading, export a private backup of the legacy local and sync state. Do not share its contents.
- Reload with existing notes, tasks, pins and actions; verify all survive, including ordering and preferred action.
- Create a note exceeding 8 KiB, reload, verify the full text and other records. Check the sync usage indicator.
- Modify one task and verify only changed keys are written; delete a record and verify it stays deleted after reload.
- Simulate quota exhaustion or sync failure; verify local backup survives and status shows Saved locally. Reduce data and save again to retry sync.
- Run node --test tests/*.test.mjs locally. Concurrent edits across tabs/devices are not conflict-resolved in this phase.

## Widget customization

- Customize: hide, resize and reorder widgets using drag handles or arrow buttons. Verify live preview, Cancel and Done.
- Reload after Done; verify layout and existing widget content. Restore hidden widgets and check their data.
- Reset then Cancel must preserve the saved layout; Reset then Done restores defaults.
- Hide all widgets and restore them. Verify launcher remains usable.
- Verify compact desktop, small window and keyboard navigation. Widths are discrete thirds; mobile uses one column. Run node --test tests/*.test.mjs.

- Regression: at 1920x1080 and 1366x768, default link-only rows must stay compact, panel row must fill remaining height, and dashboard grid must not scroll globally in either edit or normal mode. Check mixed rows and small-window fallback; overflow belongs inside widgets.

## Native-agent retirement regression

- Apps opens the URI manager; existing URI configurations remain available and no agent connection controls appear.
- Approved URI actions remain usable; unapproved routes are rejected.
- Both manifests omit nativeMessaging. No native executable is required.
- Run `node --test tests/*.test.mjs apps/browser-extension/src/*.test.mjs` before merging phase 8.
