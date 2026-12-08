param([string]$Port = '', [int]$ParentProcessId = 0)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)

function Send-Event($Value) {
    [Console]::Out.WriteLine(($Value | ConvertTo-Json -Compress -Depth 5))
}

while ($true) {
    $serial = $null
    try {
        if ($ParentProcessId -gt 0 -and -not (Get-Process -Id $ParentProcessId -ErrorAction SilentlyContinue)) { break }
        $ports = @(Get-CimInstance Win32_PnPEntity -Filter "PNPClass='Ports'" |
            Where-Object { $_.ConfigManagerErrorCode -eq 0 -and $_.PNPDeviceID -like 'USB*' -and $_.Name -match '\(COM\d+\)' } |
            ForEach-Object {
                $portName = [regex]::Match($_.Name, '\((COM\d+)\)').Groups[1].Value
                [pscustomobject]@{
                    port = $portName
                    name = $_.Name
                    compatible = [bool]($_.PNPDeviceID -match 'VID_(303A|1A86|10C4|0403)')
                }
            })
        Send-Event @{ type = 'ports'; ports = $ports }
        $candidate = $null
        if ($Port) {
            $candidate = $ports | Where-Object { $_.port -eq $Port } | Select-Object -First 1
        } else {
            $compatiblePorts = @($ports | Where-Object { $_.compatible })
            if ($compatiblePorts.Count -eq 1) { $candidate = $compatiblePorts[0] }
        }
        if (-not $candidate) {
            $message = 'Colokkan ESP32 menggunakan kabel USB data'
            if ($ports.Count -gt 0) { $message = 'Pilih port ESP32 pada daftar USB di dashboard' }
            Send-Event @{ type = 'status'; state = 'waiting'; message = $message }
            Start-Sleep -Seconds 2
            continue
        }

        $serial = [System.IO.Ports.SerialPort]::new($candidate.port, 115200)
        $serial.ReadTimeout = 1000
        $serial.NewLine = "`n"
        $serial.DtrEnable = $true
        $serial.RtsEnable = $false
        $serial.Open()
        Send-Event @{ type = 'status'; state = 'connected'; port = $candidate.port; message = "USB terhubung pada $($candidate.port), menunggu data sensor" }
        while ($serial.IsOpen) {
            if ($ParentProcessId -gt 0 -and -not (Get-Process -Id $ParentProcessId -ErrorAction SilentlyContinue)) { return }
            try {
                $line = $serial.ReadLine().Trim()
                if ($line.Length -le 2048) { Send-Event @{ type = 'line'; line = $line } }
            } catch [System.TimeoutException] {
                if ([System.IO.Ports.SerialPort]::GetPortNames() -notcontains $candidate.port) { break }
            }
        }
        Send-Event @{ type = 'status'; state = 'waiting'; message = 'USB terputus, menunggu ESP32 terpasang kembali' }
    } catch {
        Send-Event @{ type = 'status'; state = 'error'; message = 'Gagal membuka USB. Tutup Serial Monitor atau Serial Plotter Arduino IDE, lalu coba lagi.' }
    } finally {
        if ($null -ne $serial) { $serial.Dispose() }
    }
    Start-Sleep -Seconds 2
}
