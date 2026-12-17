# Stage only the verified production mobile package for the Next.js static host.
$ErrorActionPreference='Stop'
$env:PSModulePath="$PSHOME\Modules"
$tools=Join-Path $env:LOCALAPPDATA 'KineHSK\tools'
$env:JAVA_HOME=Join-Path $tools 'jdk-17'
$bt=Join-Path $tools 'android-sdk\build-tools\36.0.0'
$apk=Join-Path $PSScriptRoot 'build\KineHSK-Mobile.apk'
$dest=Join-Path $PSScriptRoot '..\public\downloads'
$meta=Join-Path $PSScriptRoot '..\src\lib\android-release.json'
$fingerprint='7e9563c2bf8b361af2ab10407d3bdf4ef2acd16ac1d95ee16213340aff602b96'
$cert=& "$bt\apksigner.bat" verify --print-certs $apk
if ($LASTEXITCODE -or !($cert -match "certificate SHA-256 digest: $fingerprint$")){throw 'Unexpected release certificate.'}
$badging=& "$bt\aapt.exe" dump badging $apk
if ($LASTEXITCODE -or !($badging[0] -match "^package: name='app\.kinehsk\.mobile' versionCode='(\d+)' versionName='([0-9.]+)'")) {throw 'Invalid mobile package.'}
$code=[int]$Matches[1]
$version=$Matches[2]
$manifest=& "$bt\aapt.exe" dump xmltree $apk AndroidManifest.xml
if ($LASTEXITCODE -or !($manifest -match 'usesCleartextTraffic.*0x0$') -or ($manifest -match 'debuggable.*0xffffffff')) {throw 'Not an HTTPS release.'}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=[IO.Compression.ZipFile]::OpenRead($apk)
try {
    $data=[IO.MemoryStream]::new()
    $zip.GetEntry('assets/index.android.bundle').Open().CopyTo($data)
    $text=[Text.Encoding]::ASCII.GetString($data.ToArray())
    if (!$text.Contains('https://kine-hsk.vercel.app') -or $text.Contains('http://localhost:3100')) {throw 'Incorrect backend.'}
} finally { $zip.Dispose() }
$sha=(Get-FileHash -LiteralPath $apk -Algorithm SHA256).Hash
$info=[ordered]@{version=$version;versionCode=$code;bytes=(Get-Item -LiteralPath $apk).Length;sha256=$sha}
if (Test-Path -LiteralPath $meta) {
    $last=Get-Content -LiteralPath $meta -Raw | ConvertFrom-Json
    if ($last.sha256 -ne $sha -and $code -le $last.versionCode) {throw 'Bump versionCode in mobile/app.json before updating the public APK.'}
}
New-Item -ItemType Directory -Path $dest -Force | Out-Null
Copy-Item -LiteralPath $apk -Destination (Join-Path $dest 'KineHSK-Mobile.apk') -Force
$json=(ConvertTo-Json -InputObject $info -Compress)
$json | & node -e "const fs=require('fs');fs.writeFileSync(process.argv[1],JSON.stringify(JSON.parse(fs.readFileSync(0,'utf8')),null,2)+'\n')" $meta
if ($LASTEXITCODE) {throw 'Cannot write release manifest.'}
Write-Output "Ready for web: $version $sha"
