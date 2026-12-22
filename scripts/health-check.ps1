param(
    [string]$ContainerName = "assignment-portal",
    [int]$Port = 3001,
    [int]$MaxAttempts = 18
)

Write-Host "Waiting for container '$ContainerName' to become healthy..."
for ($i = 1; $i -le $MaxAttempts; $i++) {
    $status = (docker inspect --format '{{.State.Health.Status}}' $ContainerName 2>$null)
    if (-not $status) { $status = "starting" }
    Write-Host "Attempt ${i}/${MaxAttempts}: health=$status"

    if ($status.Trim() -eq "healthy") {
        try {
            $resp = Invoke-WebRequest -Uri "http://127.0.0.1:${Port}/api/health" -UseBasicParsing -TimeoutSec 5
            Write-Host "HTTP /api/health returned $($resp.StatusCode): $($resp.Content)"
            if ($resp.StatusCode -eq 200) {
                exit 0
            }
        } catch {
            Write-Host "HTTP check error: $($_.Exception.Message)"
        }
    }
    Start-Sleep -Seconds 3
}

Write-Host "ERROR: Portal failed health check!"
exit 1
