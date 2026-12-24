#Requires -Version 5.1
<#
.SYNOPSIS
  Send exactly one QualifiedLead test event to the TECH172 CAPI preview Worker.

.DESCRIPTION
  Uses the preview URL only. Never defaults to production.
  Prompts for BACKEND_API_KEY and a test phone number.
  Does not retry if the send outcome is uncertain.
#>
[CmdletBinding()]
param(
  [string]$PreviewUrl = 'https://8ba068be-tech172-capi.tech172.workers.dev'
)

$ErrorActionPreference = 'Stop'
$ProductionUrl = 'https://tech172-capi.tech172.workers.dev'

function Clear-Secret([ref]$Value) {
  if ($null -ne $Value.Value) { $Value.Value = $null }
  $Value.Value = $null
}

function Read-SecretPlain([string]$Prompt) {
  $secure = Read-Host -Prompt $Prompt -AsSecureString
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
}

function Get-Fingerprint([string]$Secret) {
  $sha = [System.Security.Cryptography.SHA256]::Create()
  try {
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($Secret.Trim())
    $hash = $sha.ComputeHash($bytes)
    return (-join ($hash[0..3] | ForEach-Object { $_.ToString('x2') }))
  } finally { $sha.Dispose() }
}

function Convert-ResponseBody([object]$Value) {
  if ($null -eq $Value) { return '' }
  if ($Value -is [string]) { return $Value }
  return ($Value | ConvertTo-Json -Compress -Depth 8)
}

function Read-ErrorResponseBody($ErrorRecord) {
  if ($ErrorRecord.ErrorDetails -and $ErrorRecord.ErrorDetails.Message) {
    return [string]$ErrorRecord.ErrorDetails.Message
  }
  $response = $ErrorRecord.Exception.Response
  if (-not $response) { return [string]$ErrorRecord.Exception.Message }
  try {
    $stream = $response.GetResponseStream()
    if (-not $stream) { return [string]$ErrorRecord.Exception.Message }
    $reader = New-Object System.IO.StreamReader($stream)
    try { return [string]$reader.ReadToEnd() } finally { $reader.Dispose() }
  } catch {
    return [string]$ErrorRecord.Exception.Message
  }
}

function Invoke-Json {
  param(
    [string]$Method,
    [string]$Url,
    [hashtable]$Headers = @{},
    $Body = $null
  )
  try {
    $params = @{
      Uri     = $Url
      Method  = $Method
      Headers = $Headers
    }
    if ($null -ne $Body -and [string]$Body -ne '') {
      $params.ContentType = 'application/json'
      $params.Body = [string]$Body
    }
    $resp = Invoke-RestMethod @params
    return @{ Status = 200; Body = (Convert-ResponseBody $resp); Uncertain = $false }
  } catch {
    $response = $_.Exception.Response
    if ($response -and $response.StatusCode) {
      return @{
        Status    = [int]$response.StatusCode
        Body      = (Read-ErrorResponseBody $_)
        Uncertain = $false
      }
    }
    return @{ Status = 0; Body = [string]$_.Exception.Message; Uncertain = $true }
  }
}

$PreviewUrl = $PreviewUrl.Trim().TrimEnd('/')
if ($PreviewUrl -eq $ProductionUrl -or $PreviewUrl -eq ($ProductionUrl + '/')) {
  Write-Host 'REFUSED: this script must not target the production CAPI Worker.'
  exit 2
}
if ($PreviewUrl -notmatch '^https://[a-z0-9]+-tech172-capi\.tech172\.workers\.dev$') {
  Write-Host 'REFUSED: PreviewUrl must be a versioned preview host such as https://8ba068be-tech172-capi.tech172.workers.dev'
  exit 2
}

Write-Host "Preview target: $PreviewUrl"
Write-Host 'Production URL is blocked by this script.'

$key = $null
$phone = $null
try {
  $key = Read-SecretPlain 'BACKEND_API_KEY'
  if ([string]::IsNullOrWhiteSpace($key)) { Write-Host 'AUTHENTICATION FAILURE: empty BACKEND_API_KEY.'; exit 1 }
  $key = $key.Trim()
  Write-Host ("Entered key fingerprint (SHA-256 prefix): " + (Get-Fingerprint $key))

  $phone = Read-Host 'Test phone number (include country code; use a number you control)'
  $digits = ($phone -replace '[^0-9]', '')
  if ($digits.Length -lt 8 -or $digits.Length -gt 15) {
    Write-Host 'VALIDATION FAILURE: phone number must contain 8 to 15 digits.'
    exit 1
  }

  Write-Host 'Checking preview health...'
  $health = Invoke-Json -Method GET -Url ($PreviewUrl + '/')
  if ($health.Uncertain) {
    Write-Host 'HEALTH CHECK FAILED: outcome uncertain. No event was sent.'
    Write-Host $health.Body
    exit 1
  }
  Write-Host ("Health HTTP " + $health.Status + ': ' + $health.Body)
  $healthJson = $null
  try { $healthJson = $health.Body | ConvertFrom-Json } catch { }
  if ($health.Status -ne 200 -or -not $healthJson -or $healthJson.ok -ne $true) {
    Write-Host 'HEALTH CHECK FAILED: preview Worker did not return ok=true. No event was sent.'
    exit 1
  }
  foreach ($field in @('service', 'test_mode', 'attribution_store', 'backend_events')) {
    if ($null -eq $healthJson.$field) {
      Write-Host ("HEALTH CHECK FAILED: missing field " + $field + '. No event was sent.')
      exit 1
    }
  }
  if ($healthJson.test_mode -ne $true) {
    Write-Host 'REFUSED: preview health reported test_mode is not true. No event was sent.'
    exit 1
  }
  if ($healthJson.backend_events -ne $true) {
    Write-Host 'REFUSED: preview Worker has no BACKEND_API_KEY configured. No event was sent.'
    exit 1
  }

  Write-Host 'Checking backend authentication...'
  $auth = Invoke-Json -Method GET -Url ($PreviewUrl + '/backend/auth-check') -Headers @{ Authorization = ('Bearer ' + $key) }
  if ($auth.Uncertain) {
    Write-Host 'AUTHENTICATION CHECK FAILED: outcome uncertain. No event was sent.'
    exit 1
  }
  if ($auth.Status -eq 404) {
    Write-Host 'NOTE: this preview version has no /backend/auth-check route yet. Continuing with the event send.'
  } elseif ($auth.Status -eq 401 -or $auth.Status -eq 403) {
    Write-Host 'AUTHENTICATION FAILURE: preview Worker rejected BACKEND_API_KEY.'
    Write-Host $auth.Body
    exit 1
  } elseif ($auth.Status -ne 200) {
    Write-Host ("AUTHENTICATION CHECK FAILED: HTTP " + $auth.Status)
    Write-Host $auth.Body
    exit 1
  } else {
    Write-Host ('Auth check HTTP 200: ' + $auth.Body)
  }

  $eventId = 'preview-ql-' + [guid]::NewGuid().ToString('N')
  $payload = @{
    phone    = ('+' + $digits)
    event_id = $eventId
  } | ConvertTo-Json -Compress

  Write-Host ("Sending exactly one QualifiedLead through /backend/preview-test with event_id " + $eventId)
  $send = Invoke-Json -Method POST -Url ($PreviewUrl + '/backend/preview-test') -Headers @{ Authorization = ('Bearer ' + $key) } -Body $payload

  if ($send.Uncertain) {
    Write-Host 'UNCERTAIN OUTCOME: the request failed before a definitive HTTP response. The event was NOT retried.'
    Write-Host $send.Body
    exit 3
  }

  Write-Host ("Event HTTP " + $send.Status + ': ' + $send.Body)

  if ($send.Status -eq 401 -or $send.Status -eq 403) {
    Write-Host 'AUTHENTICATION FAILURE: the preview Worker rejected the key or refused the route.'
    exit 1
  }
  if ($send.Status -eq 400 -or $send.Status -eq 413) {
    Write-Host 'VALIDATION FAILURE: the preview Worker rejected the event payload.'
    exit 1
  }
  if ($send.Status -eq 502) {
    Write-Host 'META API FAILURE: the Worker reached Meta, but Meta did not accept the event.'
    exit 1
  }
  if ($send.Status -eq 503) {
    Write-Host 'CONFIGURATION FAILURE: backend events are not configured on the preview Worker.'
    exit 1
  }
  if ($send.Status -ne 200) {
    Write-Host 'UNEXPECTED FAILURE: see the HTTP status and body above. The event was not retried.'
    exit 1
  }

  Write-Host 'SUCCESS: one QualifiedLead test event was accepted. Check Meta Events Manager -> Test events.'
  exit 0
}
finally {
  Clear-Secret ([ref]$key)
  $phone = $null
  $digits = $null
  $payload = $null
  [GC]::Collect()
}
