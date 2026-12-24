# Optional Authenticode signing. Only run on an ephemeral, trusted Windows runner.
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true' -or $env:GITHUB_REF -ne 'refs/heads/main') {
    throw 'Signing requires the main branch on GitHub Actions.'
}
if (!$env:CERT_DATA -and !$env:CERT_PASSWORD) {
    Write-Host 'No Windows signing certificate configured. Building a test installer.'
    exit 0
}
if (!$env:CERT_DATA -or !$env:CERT_PASSWORD) { throw 'Both certificate secrets are required.' }
$path = Join-Path $env:RUNNER_TEMP ('signing-' + [guid]::NewGuid() + '.pfx')
try {
    [IO.File]::WriteAllBytes($path, [Convert]::FromBase64String($env:CERT_DATA))
    $password = ConvertTo-SecureString -String $env:CERT_PASSWORD -AsPlainText -Force
    $cert = Import-PfxCertificate -FilePath $path -CertStoreLocation Cert:\CurrentUser\My -Password $password |
        Where-Object { $_.HasPrivateKey } | Select-Object -First 1
    if (!$cert -or $cert.NotAfter -le (Get-Date)) { throw 'No usable code signing certificate.' }
    $options = @{bundle=@{windows=@{
        certificateThumbprint=$cert.Thumbprint
        digestAlgorithm='sha256'
        timestampUrl='http://timestamp.digicert.com'
        tsp=$true
    }}}
    $options | ConvertTo-Json -Depth 4 | Set-Content -Encoding ascii (Join-Path $env:RUNNER_TEMP 'sign.json')
} finally {
    Remove-Item -LiteralPath $path -Force -ErrorAction SilentlyContinue
}
