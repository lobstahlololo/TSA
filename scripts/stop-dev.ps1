# Stops any node process whose command line runs vite (the dev server).
Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
  Where-Object { $_.CommandLine -like '*vite*' } |
  ForEach-Object {
    Stop-Process -Id $_.ProcessId -Force
    Write-Output "stopped $($_.ProcessId)"
  }
