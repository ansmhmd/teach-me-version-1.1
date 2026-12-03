param(
  [string]$Label = "teach-me-v2"
)

$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$stamp = Get-Date -Format "yyyy-MM-dd-HHmm"
$dest = Join-Path $root "handoff\$Label-$stamp"
$zip = "$dest.zip"

New-Item -ItemType Directory -Path $dest -Force | Out-Null

function Test-SafeFile($file) {
  $full = $file.FullName
  if ($full -match '\\(node_modules|dist|coverage|handoff|\.git)\\') { return $false }
  if ($file.Name -like '.env*' -and $file.Name -ne '.env.example') { return $false }
  if ($file.Extension -in @('.log', '.tmp', '.pyc')) { return $false }
  return $true
}

function Copy-SafePath($relativePath) {
  $source = Join-Path $root $relativePath
  if (-not (Test-Path -LiteralPath $source)) { return }

  $item = Get-Item -LiteralPath $source
  if (-not $item.PSIsContainer) {
    if (-not (Test-SafeFile $item)) { return }
    $targetFile = Join-Path $dest $relativePath
    $targetDir = Split-Path -Path $targetFile -Parent
    if (-not (Test-Path -LiteralPath $targetDir)) {
      New-Item -ItemType Directory -Path $targetDir -Force | Out-Null
    }
    Copy-Item -LiteralPath $item.FullName -Destination $targetFile -Force
    return
  }

  Get-ChildItem -LiteralPath $source -Recurse -File | Where-Object { Test-SafeFile $_ } | ForEach-Object {
    $rel = $_.FullName.Substring($source.Length).TrimStart('\', '/')
    $targetFile = Join-Path (Join-Path $dest $relativePath) $rel
    $targetDir = Split-Path -Path $targetFile -Parent
    if (-not (Test-Path -LiteralPath $targetDir)) {
      New-Item -ItemType Directory -Path $targetDir -Force | Out-Null
    }
    Copy-Item -LiteralPath $_.FullName -Destination $targetFile -Force
  }
}

$includes = @(
  'CLAUDE.md',
  'DESIGN.md',
  'README.md',
  'package.json',
  'tsconfig.json',
  'docs',
  'apps\web-v2',
  'apps\api\src',
  'apps\api\package.json',
  'apps\api\tsconfig.json',
  'apps\api\tsconfig.build.json',
  'apps\api\nest-cli.json',
  'apps\api\.env.example',
  'apps\web\package.json',
  'supabase\migrations'
)

foreach ($path in $includes) {
  Copy-SafePath $path
}

$readme = @"
TEACH ME — CLAUDE HANDOFF BUNDLE
Generated: $stamp

START HERE: docs\HANDOFF.md
Then read: CLAUDE.md, docs\SPEC.md, DESIGN.md, docs\CODE_MAP.md,
docs\ARCHITECTURE.md, docs\BUILD_AND_VERIFY.md, docs\KNOWN_GAPS.md, docs\adr\*.md.

This bundle intentionally excludes:
- node_modules, dist, coverage
- all .env files except .env.example
- .git, logs and temporary files

The full local source is still in the original project folder. This bundle is for review,
study and safe continuation — not a replacement for running the app.
"@

Set-Content -LiteralPath (Join-Path $dest 'HANDOFF_README.txt') -Value $readme -Encoding UTF8

Get-ChildItem -LiteralPath $dest -Recurse -File |
  ForEach-Object { $_.FullName.Substring($dest.Length + 1) } |
  Sort-Object |
  Set-Content -LiteralPath (Join-Path $dest 'MANIFEST.txt') -Encoding UTF8

if (Test-Path -LiteralPath $zip) {
  Remove-Item -LiteralPath $zip -Force
}
Compress-Archive -Path "$dest\*" -DestinationPath $zip -CompressionLevel Optimal

Write-Host "Handoff folder: $dest"
Write-Host "Handoff zip:    $zip"
