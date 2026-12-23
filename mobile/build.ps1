# Run from pnpm mobile:build. -Emulator is only for the isolated localhost test server.
param([switch]$Emulator)
$ErrorActionPreference = 'Stop'
$env:PSModulePath = "$PSHOME\Modules"
$homeDir = Join-Path $env:LOCALAPPDATA 'KineHSK'
$env:JAVA_HOME = "$homeDir\tools\jdk-17"
$env:ANDROID_HOME = "$homeDir\tools\android-sdk"
$env:GRADLE_USER_HOME = "$homeDir\gradle"
$env:EXPO_NO_TELEMETRY = '1'
$env:EXPO_NO_DOTENV = '1'
$env:NODE_ENV = 'production'
$env:EXPO_PUBLIC_KINE_ORIGIN = if ($Emulator) { 'http://localhost:3100' } else { 'https://kine-hsk.vercel.app' }
$tools = "$env:ANDROID_HOME\build-tools\36.0.0"
$key = "$homeDir\signing\KineHSK.p12"
$passFile = "$homeDir\signing\password.dpapi"
if (!(Test-Path $key) -or !(Test-Path $passFile)) { throw 'Restore the private KineHSK signing key for this Windows user.' }
Set-Location -LiteralPath $PSScriptRoot
if (!(Test-Path node_modules\expo)) { throw 'Run pnpm install --frozen-lockfile in mobile first.' }
& pnpm run prebuild
if ($LASTEXITCODE) { throw 'Expo Prebuild failed.' }
$noticeDir='android\app\src\main\assets\notices'
New-Item -ItemType Directory -Force -Path $noticeDir | Out-Null
Get-ChildItem -LiteralPath 'generated\notices' -File | ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination $noticeDir -Force }
& pnpm typecheck
if ($LASTEXITCODE) { throw 'TypeScript failed.' }
# Use an unsigned release rather than the Expo template debug identity.
$gradle = 'android\app\build.gradle'
$utf = New-Object System.Text.UTF8Encoding($false)
function Write-KineSource([string]$Path, [string]$Body) {
    [IO.File]::WriteAllText((Join-Path $PSScriptRoot $Path), $Body, $utf)
}
$source = Get-Content -LiteralPath $gradle -Raw
$release = $source.IndexOf('release {')
if ($release -lt 0) {throw 'Review the new Gradle release template.'}
$source = $source.Substring(0,$release) + $source.Substring($release).Replace('signingConfig signingConfigs.debug','signingConfig null')
Write-KineSource $gradle $source
$manifest = 'android\app\src\main\AndroidManifest.xml'
$original = (Get-Content -LiteralPath $manifest -Raw).Replace('android:usesCleartextTraffic="true"','android:usesCleartextTraffic="false"')
if (!$original.Contains('android:usesCleartextTraffic="false"')) {throw 'Review Android network policy.'}
$wrapper = 'android\gradle\wrapper\gradle-wrapper.properties'
$props = Get-Content -LiteralPath $wrapper -Raw
if (!$props.Contains('gradle-8.14.3-bin.zip')) { throw 'Check the Gradle version before upgrading.' }
if (!$props.Contains('distributionSha256Sum=')) {
    Write-KineSource $wrapper ($props.TrimEnd() + [Environment]::NewLine + 'distributionSha256Sum=bd71102213493060956ec229d946beee57158dbd89d0e62b91bca0fa2c5f3531' + [Environment]::NewLine)
}
$abi = 'arm64-v8a,armeabi-v7a'
$name = 'KineHSK-Mobile.apk'
try {
    if ($Emulator) {
        $abi='x86_64'
        $name = 'KineHSK-LocalTest.apk'
        Write-KineSource $manifest $original.Replace('android:usesCleartextTraffic="false"','android:usesCleartextTraffic="true"')
    }
    $staleRes = Join-Path $PSScriptRoot 'android\app\build\generated\res\createBundleReleaseJsAndAssets'
    if (Test-Path -LiteralPath $staleRes) { Remove-Item -Recurse -Force -LiteralPath $staleRes }
    & .\android\gradlew.bat -p android --max-workers=3 --console plain "-PreactNativeArchitectures=$abi" "-Pexpo.useLegacyPackaging=true" :app:assembleRelease
    if ($LASTEXITCODE) {throw 'Android Gradle build failed.'}
} finally {
    Write-KineSource $manifest $original
}
$apk = Join-Path $PSScriptRoot 'android\app\build\outputs\apk\release\app-release-unsigned.apk'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive=[IO.Compression.ZipFile]::OpenRead($apk)
try {
   $bundle=[IO.MemoryStream]::new()
   $archive.GetEntry('assets/index.android.bundle').Open().CopyTo($bundle)
   $data=[Text.Encoding]::ASCII.GetString($bundle.ToArray())
   if (!$data.Contains($env:EXPO_PUBLIC_KINE_ORIGIN) -or (!$Emulator -and $data.Contains("http://localhost:3100"))) {throw 'Unexpected server in bundle.'}
   if (@($archive.Entries | Where-Object FullName -like '*.mp3').Count -ne (Get-Content '..\content\mandarin.json' -Raw | ConvertFrom-Json).Count) {throw 'Missing offline recordings.'}
} finally {
   $archive.Dispose()
}
$out = Join-Path $PSScriptRoot 'build'
New-Item -ItemType Directory -Path $out -Force | Out-Null
$staging = Join-Path $out 'candidate.apk'
try {
   $password=Get-Content -LiteralPath $passFile | ConvertTo-SecureString
   $env:KINE_SIGNING_PASSWORD=[System.Net.NetworkCredential]::new('', $password).Password
   & "$tools\apksigner.bat" sign --ks $key --ks-key-alias kinehsk --ks-pass env:KINE_SIGNING_PASSWORD --v4-signing-enabled false --out $staging $apk
   if ($LASTEXITCODE) {throw 'Could not sign APK.'}
} finally {
   $env:KINE_SIGNING_PASSWORD=$null
}
$report=& "$tools\apksigner.bat" verify --verbose --print-certs $staging
if ($LASTEXITCODE -or !($report -match 'certificate SHA-256 digest: 7e9563c2bf8b361af2ab10407d3bdf4ef2acd16ac1d95ee16213340aff602b96$')) {throw 'Invalid release signature.'}
& "$tools\zipalign.exe" -c -P 16 4 $staging
if ($LASTEXITCODE) {throw 'Invalid alignment.'}
$output = Join-Path $out $name
Move-Item -Force -LiteralPath $staging -Destination $output
Write-Output "APK: $output"
Write-Output "SHA-256: $((Get-FileHash $output).Hash)"
