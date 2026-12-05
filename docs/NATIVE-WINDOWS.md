# LaunchDeck Native Agent — optional Windows add-on

The browser extension is the main product and works without this add-on. Install the agent only if you want to launch approved local applications. This experimental version supports Calculator, Notepad and File Explorer. Custom applications and folders are not yet implemented. Opera Native Messaging has been manually validated using the Chrome-compatible HKCU registry path, without Chrome installed.

## Install from source

1. Install Rust stable and MSVC build tools on Windows.
2. From the repository root run:

```sh
cargo test --manifest-path apps/native-agent/Cargo.toml
cargo build --release --manifest-path apps/native-agent/Cargo.toml
node scripts/prepare-browser.mjs opera
```

3. Load or reload dist/opera in opera://extensions and copy the extension ID.
4. From PowerShell in the repository root:

```powershell
.\scripts\register-native-windows.ps1 -Browser opera -ExtensionId YOUR_ID
```

For Chrome use -Browser chrome and the Chrome extension ID. The script installs the executable and host manifest in LOCALAPPDATA/LaunchDeck and registers the host under HKCU. No administrator rights required. Review the script before running it.

5. Open LaunchDeck, click Connect native agent and grant the optional Native Messaging permission.
6. Type calc, notepad or explorer and explicitly select the native suggestion.

## Security and scope

The agent accepts only versioned list and launch requests for fixed action IDs. It does not accept arbitrary executable paths, shell commands or arguments. Registration approves the three fixed actions for the specified extension ID. No local HTTP server or synchronized execution grants. Browser URI support is a separate feature; registered URI schemes may work without a native host, but LaunchDeck currently supports HTTP(S) only.

## Troubleshooting

If connection fails, verify the extension ID, installed executable, registry entry and browser permission. Opera and Chrome use the same HKCU Google Chrome NativeMessagingHosts registration. The installer refuses to overwrite a different browser registration; simultaneous browser setup is not yet supported. If PowerShell blocks the reviewed script, use Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force for the current session only. Web features remain available without the agent.

## Uninstall

Close the agent connection, revoke the optional browser permission (or remove the extension), and remove the applicable registration in PowerShell:

```powershell
 # Shared Chrome/Opera registration (remove only if no longer needed):
Remove-Item 'HKCU:\Software\Google\Chrome\NativeMessagingHosts\com.launchdeck.agent' -ErrorAction SilentlyContinue
```

After removing all registrations, delete the installed files in LOCALAPPDATA/LaunchDeck. Do not remove them while another browser still uses the agent.

## Development

Run node --test tests/*.test.mjs and cargo test --manifest-path apps/native-agent/Cargo.toml. Generate and commit Cargo.lock after the first successful build. No CI/CD.

## Antivirus compatibility (release blocker)

Windows testing confirmed functional operation of the optimized agent. Norton previously reported IDP.Generic via behavioral protection and later displayed a suspicious-file notification after disconnecting; the latter was not found in security history. Causation and false-positive status remain unverified. Do not disable antivirus or add exclusions. Keep native integration disconnected pending investigation. Public agent distribution requires security review, vendor submission where appropriate, and validation on a clean Windows installation with antivirus enabled.

## External application links without the agent

The launcher accepts explicit `steam://run/<app-id>`, `steam://rungameid/<app-id>`, `steam://store/<app-id>` and `vscode://settings/<setting>` routes. A confirmation precedes browser navigation. The browser and OS control handler availability and may prompt again. No native messaging permission is required. Other schemes, arbitrary arguments and local file routes are not supported. Opera runtime validation is pending.

The Apps manager supports device-local static links and parameterized routes using one `%s` placeholder in an approved parameter position. Spotify search (`spotify:search:%s`) and Steam game launch (`steam://run/%s`) are disabled-by-default presets. The final URI is validated and confirmed before navigation. Spotify handler compatibility is pending Windows/Opera testing. New schemes still require a reviewed route policy; arbitrary schemes are not supported.
