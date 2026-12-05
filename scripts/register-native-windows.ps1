param([Parameter(Mandatory=$true)][ValidatePattern('^[a-p]{32}$')][string]$ExtensionId,[Parameter(Mandatory=$true)][ValidateSet('opera','chrome')][string]$Browser)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$exe=Join-Path $root 'apps/native-agent/target/release/launchdeck-agent.exe'
if (!(Test-Path -LiteralPath $exe -PathType Leaf)){throw 'Build the release agent first.'}
$dir=Join-Path $env:LOCALAPPDATA 'LaunchDeck'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$installed=Join-Path $dir 'launchdeck-agent.exe'
Copy-Item -LiteralPath $exe -Destination $installed -Force
$manifest=Join-Path $dir ("native-host-"+$Browser+".json")
$json=@{name='com.launchdeck.agent';description='LaunchDeck local agent';path=$installed;type='stdio';allowed_origins=@("chrome-extension://$ExtensionId/")} | ConvertTo-Json -Depth 4
[IO.File]::WriteAllText($manifest,$json,(New-Object Text.UTF8Encoding($false)))
$key=if($Browser -eq 'opera'){'HKCU:\Software\Opera Software\NativeMessagingHosts\com.launchdeck.agent'}else{'HKCU:\Software\Google\Chrome\NativeMessagingHosts\com.launchdeck.agent'}
New-Item -Path $key -Force | Out-Null
Set-Item -Path $key -Value $manifest
Write-Host "Registered $Browser host for $ExtensionId"
