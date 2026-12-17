# Build on Windows. Credentials stay in the current user's profile, outside Git.
param([switch]$PrepareSigning)
$ErrorActionPreference = 'Stop'
# pnpm can inherit another PowerShell version's modules. Use the built-in DPAPI cmdlets.
$env:PSModulePath = "$PSHOME\Modules"
$kine = Join-Path $env:LOCALAPPDATA 'KineHSK'
$tools = Join-Path $kine 'tools'
$secrets = Join-Path $kine 'signing'
$keystore = Join-Path $secrets 'KineHSK.p12'
$protectedPassword = Join-Path $secrets 'password.dpapi'
$links = Join-Path $PSScriptRoot '..\public\.well-known\assetlinks.json'
$package = 'app.kinehsk.android'
$outputDir = Join-Path $PSScriptRoot 'build'

if (Test-Path "$tools\jdk-17\bin\keytool.exe") { $env:JAVA_HOME = "$tools\jdk-17" }
if (Test-Path "$tools\android-sdk\platforms\android-36\android.jar") {
    $env:ANDROID_HOME = "$tools\android-sdk"
}
$env:GRADLE_USER_HOME = Join-Path $kine 'gradle'
if (!$env:JAVA_HOME -or !(Test-Path "$env:JAVA_HOME\bin\keytool.exe")) {
    throw 'Install JDK 17 and set JAVA_HOME.'
}
$keytool = Join-Path $env:JAVA_HOME 'bin\keytool.exe'
if (!$PrepareSigning) {
    $buildTools = "$env:ANDROID_HOME\build-tools\35.0.0"
    $signer = "$buildTools\apksigner.bat"
    if (!(Test-Path $signer)) { throw 'Install Android Build Tools 35.0.0 and set ANDROID_HOME.' }
    & "$PSScriptRoot\gradlew.bat" -p $PSScriptRoot --console plain :app:assembleRelease
    if ($LASTEXITCODE) { throw 'Release build failed.' }
}
New-Item -Path $outputDir -ItemType Directory -Force | Out-Null

try {
    if (!(Test-Path $keystore) -or !(Test-Path $protectedPassword)) {
        if ((Test-Path $links) -or (Test-Path $keystore) -or (Test-Path $protectedPassword)) {
            throw "Missing signing key or password. Restore the original signing files to $secrets."
        }
        New-Item -Path $secrets -ItemType Directory -Force | Out-Null
        $bytes = New-Object byte[] 32
        $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
        try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
        $env:KINE_SIGNING_PASSWORD = [Convert]::ToBase64String($bytes)
        $secure = ConvertTo-SecureString $env:KINE_SIGNING_PASSWORD -AsPlainText -Force
        ConvertFrom-SecureString $secure | Set-Content -LiteralPath $protectedPassword -Encoding ASCII
        & $keytool -genkeypair -storetype PKCS12 -keystore $keystore -alias kinehsk -keyalg RSA -keysize 3072 -validity 10950 -dname 'CN=KineHSK' -storepass:env KINE_SIGNING_PASSWORD
        if ($LASTEXITCODE) { throw 'Could not create signing key.' }
    } else {
        $secure = Get-Content -LiteralPath $protectedPassword | ConvertTo-SecureString
        $env:KINE_SIGNING_PASSWORD = [System.Net.NetworkCredential]::new('', $secure).Password
    }
    $cert = Join-Path $outputDir 'signing-cert.der'
    & $keytool -exportcert -keystore $keystore -alias kinehsk -storepass:env KINE_SIGNING_PASSWORD -file $cert
    if ($LASTEXITCODE) { throw 'Could not read signing certificate.' }
    $sha = (Get-FileHash $cert -Algorithm SHA256).Hash
    $fingerprint = $sha -replace '(..)(?!$)', '$1:'
    if (!(Test-Path $links)) {
        New-Item -Path (Split-Path $links) -ItemType Directory -Force | Out-Null
        $entry = [ordered]@{
            relation = @('delegate_permission/common.handle_all_urls')
            target = [ordered]@{
                namespace = 'android_app'
                package_name = $package
                sha256_cert_fingerprints = @($fingerprint)
            }
        }
        ConvertTo-Json -InputObject @($entry) -Depth 5 | Set-Content -LiteralPath $links -Encoding ASCII
    }
    $statements = Get-Content -LiteralPath $links -Raw | ConvertFrom-Json
    if (!($statements | Where-Object {
        $_.relation -contains 'delegate_permission/common.handle_all_urls' -and
        $_.target.namespace -eq 'android_app' -and $_.target.package_name -eq $package -and
        $_.target.sha256_cert_fingerprints -contains $fingerprint
    })) { throw 'The signing certificate does not match assetlinks.json.' }
    if ($PrepareSigning) { return }

    $release = Join-Path $PSScriptRoot 'app\build\outputs\apk\release'
    $signed = Join-Path $release 'app-release.apk'
    & $signer sign --ks $keystore --ks-key-alias kinehsk --ks-pass env:KINE_SIGNING_PASSWORD --v4-signing-enabled false --out $signed "$release\app-release-unsigned.apk"
    if ($LASTEXITCODE) { throw 'APK signing failed.' }
    $env:KINE_SIGNING_PASSWORD = $null
    $report = & $signer verify --verbose --print-certs $signed
    if ($LASTEXITCODE -or !($report -match "certificate SHA-256 digest: $sha$")) {
        throw 'APK signature verification failed.'
    }
    & "$buildTools\zipalign.exe" -c 4 $signed
    if ($LASTEXITCODE) { throw 'APK alignment verification failed.' }
    $output = Join-Path $outputDir 'KineHSK.apk'
    Copy-Item -LiteralPath $signed -Destination $output -Force
    Write-Output "Signed APK: $output"
    Write-Output "SHA-256: $((Get-FileHash -LiteralPath $output).Hash)"
} finally {
    $env:KINE_SIGNING_PASSWORD = $null
}
