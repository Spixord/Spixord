# Enable TLS for secure downloads
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

Write-Host "Spixord Bootstrap Utility for Windows" -ForegroundColor Cyan

# Ensure script is running as Administrator
function Ensure-Admin {
    if (-not ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
        Write-Host "Administrator privileges required for first-time setup." -ForegroundColor Yellow
        Write-Host "Relaunching script with elevation..." -ForegroundColor Cyan
        Start-Process powershell "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`"" -Verb RunAs
        exit
    }
}
Ensure-Admin

# Detect Windows Version
$OS = (Get-CimInstance Win32_OperatingSystem).Caption
Write-Host "Detected OS: $OS" -ForegroundColor Green

# Track installation failures
$failedInstalls = @()

# Utility: check if command exists
function Command-Exists {
    param ([string]$command)
    return [bool](Get-Command $command -ErrorAction SilentlyContinue)
}

function Enable-WSL2-VMP {
    Write-Host "Checking WSL2, Virtual Machine Platform, and Hypervisor Platform..." -ForegroundColor Yellow

    $wslStatus  = Get-WindowsOptionalFeature -Online -FeatureName Microsoft-Windows-Subsystem-Linux
    $vmpStatus  = Get-WindowsOptionalFeature -Online -FeatureName VirtualMachinePlatform
    $hvStatus   = Get-WindowsOptionalFeature -Online -FeatureName HypervisorPlatform

    if ($wslStatus.State -ne "Enabled") {
        Write-Host "Enabling WSL2..." -ForegroundColor Cyan
        Enable-WindowsOptionalFeature -Online -FeatureName Microsoft-Windows-Subsystem-Linux -NoRestart
    } else { Write-Host "WSL2 already enabled." -ForegroundColor Green }

    if ($vmpStatus.State -ne "Enabled") {
        Write-Host "Enabling Virtual Machine Platform..." -ForegroundColor Cyan
        Enable-WindowsOptionalFeature -Online -FeatureName VirtualMachinePlatform -NoRestart
    } else { Write-Host "Virtual Machine Platform already enabled." -ForegroundColor Green }

    if ($hvStatus.State -ne "Enabled") {
        Write-Host "Enabling Hypervisor Platform..." -ForegroundColor Cyan
        Enable-WindowsOptionalFeature -Online -FeatureName HypervisorPlatform -NoRestart
    } else { Write-Host "Hypervisor Platform already enabled." -ForegroundColor Green }

    if ($wslStatus.State -ne "Enabled" -or $vmpStatus.State -ne "Enabled" -or $hvStatus.State -ne "Enabled") {
        Write-Host "A system restart is required. Please restart Windows and rerun this script." -ForegroundColor Red
        exit 1
    }
}
Enable-WSL2-VMP

function Install-Scoop {
    if (-not (Command-Exists "scoop")) {
        Write-Host "Installing Scoop (user mode)..." -ForegroundColor Yellow
        try {
            Invoke-RestMethod -Uri https://get.scoop.sh | Invoke-Expression
            Write-Host "Scoop installed successfully!" -ForegroundColor Green
        } catch {
            Write-Host "Failed to install Scoop." -ForegroundColor Red
            $failedInstalls += "Scoop"
        }
    } else { Write-Host "Scoop already installed." -ForegroundColor Green }
}
Install-Scoop

# Install Task via Scoop
function Install-Task {
    if (-not (Command-Exists "task")) {
        Write-Host "Installing Task..." -ForegroundColor Yellow
        try {
            scoop install task
            Write-Host "Task installed successfully!" -ForegroundColor Green
        } catch {
            Write-Host "Failed to install Task." -ForegroundColor Red
            $failedInstalls += "Task"
        }
    } else { Write-Host "Task already installed." -ForegroundColor Green }
}
Install-Task

# Install Docker Desktop
$dockerInstallerUrl = "https://desktop.docker.com/win/main/amd64/Docker%20Desktop%20Installer.exe"
$dockerInstallerPath = "$env:TEMP\DockerDesktopInstaller.exe"

function Install-Docker {
    Write-Host "Installing Docker Desktop..." -ForegroundColor Yellow

    if (Command-Exists "docker") {
        Write-Host "Docker already installed." -ForegroundColor Green
        return
    }

    # Download installer if not present
    if (-not (Test-Path $dockerInstallerPath)) {
        Write-Host "Downloading Docker Desktop Installer..." -ForegroundColor Cyan
        Invoke-WebRequest -Uri $dockerInstallerUrl -OutFile $dockerInstallerPath
    }

    # Run installer silently (if supported)
    Write-Host "Running Docker Desktop Installer..." -ForegroundColor Cyan
    Start-Process -FilePath $dockerInstallerPath -Wait -NoNewWindow

    if (Command-Exists "docker") {
        Write-Host "Docker installation complete!" -ForegroundColor Green
    } else {
        Write-Host "Docker installation may have failed. Please check manually." -ForegroundColor Red
        $failedInstalls += "Docker"
    }
}
Install-Docker

if ($failedInstalls.Count -eq 0) {
    Write-Host "All tools installed successfully!" -ForegroundColor Green
    Write-Host "Running Task setup..." -ForegroundColor Cyan
    task setup
} else {
    Write-Host "Setup completed with errors. Tools not installed:" -ForegroundColor Red
    $failedInstalls | ForEach-Object { Write-Host "$_" -ForegroundColor Red }
    Write-Host "Please address the issues and rerun the script." -ForegroundColor Yellow
}
