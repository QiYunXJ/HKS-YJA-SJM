param(
  [int]$Port = 8080
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootFull = [System.IO.Path]::GetFullPath($root)

$types = @{
  '.html' = 'text/html; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.svg'  = 'image/svg+xml'
  '.png'  = 'image/png'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.ico'  = 'image/x-icon'
  '.mp4'  = 'video/mp4'
  '.webm' = 'audio/webm'
  '.txt'  = 'text/plain; charset=utf-8'
}

$listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $Port)
$listener.Start()
Write-Host ("Yinling Xiangban server started: http://localhost:{0}/" -f $Port)
Write-Host "Press Ctrl+C to stop."

while ($true) {
  $client = $null
  try {
    $client = $listener.AcceptTcpClient()
    $stream = $client.GetStream()
    $stream.ReadTimeout = 5000

    $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::UTF8)
    $first = $reader.ReadLine()
    if ([string]::IsNullOrEmpty($first)) { $client.Close(); continue }

    $parts = $first.Split(' ')
    $rawPath = if ($parts.Length -ge 2) { $parts[1] } else { '/' }

    $n = 0
    while ($n -lt 100) {
      $line = $reader.ReadLine()
      $n = $n + 1
      if ([string]::IsNullOrEmpty($line)) { break }
    }

    $rawPath = $rawPath.Split('?')[0]
    $decoded = [System.Uri]::UnescapeDataString($rawPath)
    if ($decoded -eq '/' -or $decoded -eq '') { $decoded = '/index.html' }

    $rel = $decoded.TrimStart('/') -replace '/', '\'
    $full = [System.IO.Path]::GetFullPath((Join-Path $root $rel))

    if (-not $full.StartsWith($rootFull)) {
      throw 'forbidden path'
    }

    if (Test-Path -LiteralPath $full -PathType Leaf) {
      $bytes = [System.IO.File]::ReadAllBytes($full)
      $ext = [System.IO.Path]::GetExtension($full).ToLower()
      $ctype = $types[$ext]
      if (-not $ctype) { $ctype = 'application/octet-stream' }
      $head = "HTTP/1.1 200 OK`r`nContent-Type: $ctype`r`nContent-Length: $($bytes.Length)`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n"
      $hb = [System.Text.Encoding]::ASCII.GetBytes($head)
      $stream.Write($hb, 0, $hb.Length)
      $stream.Write($bytes, 0, $bytes.Length)
      $stream.Flush()
      Write-Host ("200 {0}" -f $decoded)
    }
    else {
      $body = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found: $decoded")
      $head = "HTTP/1.1 404 Not Found`r`nContent-Type: text/plain; charset=utf-8`r`nContent-Length: $($body.Length)`r`nConnection: close`r`n`r`n"
      $hb = [System.Text.Encoding]::ASCII.GetBytes($head)
      $stream.Write($hb, 0, $hb.Length)
      $stream.Write($body, 0, $body.Length)
      $stream.Flush()
      Write-Host ("404 {0}" -f $decoded)
    }

    $client.Close()
  }
  catch {
    if ($client) { try { $client.Close() } catch { } }
  }
}
