$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$oldFiles = @("server.ts", "server", "bun.lock")
foreach ($relative in $oldFiles) {
    $target = Join-Path $root $relative
    if (Test-Path -LiteralPath $target) {
        Remove-Item -LiteralPath $target -Recurse -Force
        Write-Host "Removed old Node.js backend item: $relative"
    }
}
Write-Host "Cleanup complete. React TypeScript files under src/ were not changed."
