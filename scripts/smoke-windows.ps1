# Run only on a fresh Windows CI worker. Install into a unique test directory.
param(
    [string]$Folder = (Join-Path $env:RUNNER_TEMP ('autodj-test-' + [guid]::NewGuid())),
    [string]$InstallerDir = 'src-tauri/target/release/bundle/nsis',
    [string]$ExpectedControl = 'Uruchom automat'
)
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true') { throw 'Run this test in GitHub Actions.' }
$installer = Get-ChildItem (Join-Path $InstallerDir '*.exe') | Select-Object -First 1
if (-not $installer) { throw 'Installer not found.' }
$process = Start-Process -FilePath $installer.FullName -ArgumentList "/S /D=$folder" -PassThru -Wait
if ($process.ExitCode -ne 0) { throw "Installer exit code: $($process.ExitCode)" }
$exe = Join-Path $folder 'autodj-shift.exe'
if (-not (Test-Path $exe)) { throw "Application not installed in $folder" }
Get-FileHash -Path $installer.FullName -Algorithm SHA256 | Format-List
$env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = '--force-renderer-accessibility'
$app = Start-Process $exe -PassThru
try {
    Add-Type -AssemblyName UIAutomationClient
    Add-Type -AssemblyName UIAutomationTypes
    $prop = [System.Windows.Automation.AutomationElement]::NameProperty
    $condition = [System.Windows.Automation.PropertyCondition]::new($prop, $ExpectedControl)
    for ($i = 0; $i -lt 50; $i++) {
        Start-Sleep -Seconds 1
        $app.Refresh()
        if ($app.HasExited) { throw "Application exited: $($app.ExitCode)" }
        if ($app.MainWindowHandle -eq 0) { continue }
        $window = [System.Windows.Automation.AutomationElement]::FromHandle($app.MainWindowHandle)
        $button = $window.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $condition)
        if ($null -ne $button) {
            Write-Host "Installed application is running. Found $($button.Current.Name) in $($app.MainWindowTitle)."
            return
        }
    }
    throw "Control $ExpectedControl not found. Window: $($app.MainWindowTitle)"
} finally {
    if (-not $app.HasExited) { Stop-Process -Id $app.Id }
}
