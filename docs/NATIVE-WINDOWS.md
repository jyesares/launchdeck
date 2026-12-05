# Experimental Windows native agent
Build with Rust stable and MSVC tools: cargo test --manifest-path apps/native-agent/Cargo.toml; cargo build --release --manifest-path apps/native-agent/Cargo.toml.
Prepare and reload the extension. Copy its ID from the extensions page. In PowerShell run .\scripts\register-native-windows.ps1 -Browser opera -ExtensionId YOUR_ID.
Opera registry discovery is experimental. Chrome can be registered separately with -Browser chrome and its own ID.
Click Connect native agent and approve permission. Type calc, notepad or explorer and explicitly select the native suggestion. Registration approves only these fixed system apps; no custom paths or arguments. No HTTP server.
To uninstall, remove the corresponding HKCU NativeMessagingHosts/com.launchdeck.agent key, revoke permission and remove installed files in LOCALAPPDATA/LaunchDeck. Generate and commit Cargo.lock after first successful build. No CI/CD.
