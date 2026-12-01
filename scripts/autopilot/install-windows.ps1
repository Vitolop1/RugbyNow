$ErrorActionPreference = 'Stop'
$taskName = 'RugbyNOW PDD Autopilot WSL'
$taskUser = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$taskAction = New-ScheduledTaskAction -Execute 'C:\Windows\System32\wsl.exe' -Argument '-d Ubuntu --exec /home/pc/.local/bin/rugbynow-wsl-keepalive'
$logonTrigger = New-ScheduledTaskTrigger -AtLogOn -User $taskUser
$recoveryTrigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5)
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)
$principal = New-ScheduledTaskPrincipal -UserId $taskUser -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName $taskName -Action $taskAction -Trigger @($logonTrigger,$recoveryTrigger) -Settings $settings -Principal $principal -Description 'Recover Ubuntu every five minutes, keep WSL attached, and run only due enabled observe ticks. Never re-enables stopped automation.' -Force | Select-Object TaskName,State
Start-ScheduledTask -TaskName $taskName
Get-ScheduledTaskInfo -TaskName $taskName | Select-Object LastRunTime,LastTaskResult,NextRunTime
