param(
  [Parameter(Mandatory = $true)]
  [string]$InputDir
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$repo = Split-Path $PSScriptRoot -Parent
$arsenalDir = Join-Path $repo 'site\assets\arsenal'
$manifestPath = Join-Path $PSScriptRoot 'arsenal-quad-manifest.json'
$manifest = Get-Content $manifestPath -Raw | ConvertFrom-Json

$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' } | Select-Object -First 1
$ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
$ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, 84L)

function Save-ResizedJpg($img, [System.Drawing.Rectangle]$srcRect, [string]$dstPath) {
  $bmp = New-Object System.Drawing.Bitmap(800, 450)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.DrawImage($img, (New-Object System.Drawing.Rectangle(0, 0, 800, 450)), $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
  $bmp.Save($dstPath, $codec, $ep)
  $g.Dispose(); $bmp.Dispose()
}

$files = Get-ChildItem -Path $InputDir -File | Where-Object { $_.Extension -match '^\.(png|jpg|jpeg|webp)$' }
$updated = 0

foreach ($f in $files) {
  $base = [System.IO.Path]::GetFileNameWithoutExtension($f.Name)

  # 1. Check direct item ID match (e.g., nat-inf-02.png)
  if ($base -match '^(nat|org|uni)-(inf|art|air|nav|str)-\d{2}$') {
    $dst = Join-Path $arsenalDir ($base + '.jpg')
    $img = [System.Drawing.Image]::FromFile($f.FullName)
    $rect = New-Object System.Drawing.Rectangle(0, 0, $img.Width, $img.Height)
    Save-ResizedJpg $img $rect $dst
    $img.Dispose()
    Write-Host "Updated single asset: $base.jpg"
    $updated++
    continue
  }

  # 2. Check quad-grid ID prefix match (e.g., A01.png, B04_grid.png)
  if ($base -match '^([AB]\d{2})(?:[^0-9A-Za-z].*)?$') {
    $gridId = $Matches[1].ToUpperInvariant()
    $entries = $manifest.grids.$gridId
    if (-not $entries) { continue }
    $img = [System.Drawing.Image]::FromFile($f.FullName)
    if ($entries.Count -eq 1) {
      $dst = Join-Path $repo ($entries[0].target -replace '/', '\')
      $rect = New-Object System.Drawing.Rectangle(0, 0, $img.Width, $img.Height)
      Save-ResizedJpg $img $rect $dst
      Write-Host "Updated $gridId -> $($entries[0].id).jpg"
      $updated++
    } else {
      $hw = [int]($img.Width / 2); $hh = [int]($img.Height / 2)
      $padX = 14; $padY = 8
      $rects = @(
        (New-Object System.Drawing.Rectangle(0, 0, ($hw - $padX), ($hh - $padY))),
        (New-Object System.Drawing.Rectangle(($hw + $padX), 0, ($img.Width - $hw - $padX), ($hh - $padY))),
        (New-Object System.Drawing.Rectangle(0, ($hh + $padY), ($hw - $padX), ($img.Height - $hh - $padY))),
        (New-Object System.Drawing.Rectangle(($hw + $padX), ($hh + $padY), ($img.Width - $hw - $padX), ($img.Height - $hh - $padY)))
      )
      for ($i = 0; $i -lt [Math]::Min($entries.Count, 4); $i++) {
        $dst = Join-Path $repo ($entries[$i].target -replace '/', '\')
        Save-ResizedJpg $img $rects[$i] $dst
        Write-Host "Sliced $gridId[$i] -> $($entries[$i].id).jpg"
        $updated++
      }
    }
    $img.Dispose()
  }
}

Write-Host "Total Arsenal images upgraded: $updated"
Set-Location $repo
node --test site/tests/ttfs.test.mjs
