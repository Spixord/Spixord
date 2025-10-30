# Enable TLS for secure downloads
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

Write-Host "Spixord Bootstrap Utility for Windows" -ForegroundColor Cyan

# Detect Windows Version
$OS = (Get-CimInstance Win32_OperatingSystem).Caption
Write-Host "Detected OS: $OS" -ForegroundColor Green

# Track installation failures
$failedInstalls = @()

# Function to check command existence
function Command-Exists {
    param ([string]$command)
    return [bool](Get-Command $command -ErrorAction SilentlyContinue)
}

# Function to install Scoop (Windows package manager)
function Install-Scoop {
    if (-not (Command-Exists "scoop")) {
        Write-Host "Installing Scoop..." -ForegroundColor Yellow
        try {
            Invoke-RestMethod -Uri https://get.scoop.sh | Invoke-Expression
            Write-Host "Scoop installed successfully!" -ForegroundColor Green
        } catch {
            Write-Host "Failed to install Scoop." -ForegroundColor Red
            $failedInstalls += "Scoop"
        }
    } else {
        Write-Host "Scoop already installed." -ForegroundColor Green
    }
}

# Function to install Task
function Install-Task {
    if (-not (Command-Exists "task")) {
        Write-Host "Installing Task..." -ForegroundColor Yellow
        try {
            scoop install task
            Write-Host "Task installed successfully." -ForegroundColor Green
        } catch {
            Write-Host "Failed to install Task." -ForegroundColor Red
            $failedInstalls += "Task"
        }
    } else {
        Write-Host "Task already installed." -ForegroundColor Green
    }
}

function Ensure-WSL2-VMP {
    Write-Host "Checking WSL2 and Virtual Machine Platform status..." -ForegroundColor Yellow

    # Check if WSL is enabled
    $wslStatus = Get-WindowsOptionalFeature -Online -FeatureName Microsoft-Windows-Subsystem-Linux
    if ($wslStatus.State -eq "Enabled") {
        Write-Host "WSL2 is already enabled." -ForegroundColor Green
    } else {
        Write-Host "Enabling WSL2..."
        Enable-WindowsOptionalFeature -Online -FeatureName Microsoft-Windows-Subsystem-Linux -NoRestart
    }

    # Check if Virtual Machine Platform is enabled
    $vmpStatus = Get-WindowsOptionalFeature -Online -FeatureName VirtualMachinePlatform
    if ($vmpStatus.State -eq "Enabled") {
        Write-Host "Virtual Machine Platform is already enabled." -ForegroundColor Green
    } else {
        Write-Host "Enabling Virtual Machine Platform..."
        Enable-WindowsOptionalFeature -Online -FeatureName VirtualMachinePlatform -NoRestart
    }

    # Check if any of them required a restart
    if ($wslStatus.State -ne "Enabled" -or $vmpStatus.State -ne "Enabled") {
        Write-Host "A system restart is required. Please restart and rerun the script." -ForegroundColor Red
        exit 1
    }
}

# Define Docker Installer URL and Path
$dockerInstallerUrl = "https://desktop.docker.com/win/main/amd64/Docker%20Desktop%20Installer.exe"
$dockerInstallerPath = "$env:TEMP\DockerDesktopInstaller.exe"

function Install-Docker {
    Write-Host "Installing Docker without Winget..." -ForegroundColor Yellow

    # Check if Docker is already installed
    if (Get-Command docker -ErrorAction SilentlyContinue) {
        Write-Host "Docker is already installed." -ForegroundColor Green
    } else {
        # Download Docker Installer if not already present
        if (!(Test-Path $dockerInstallerPath)) {
            Write-Host "Downloading Docker Desktop Installer..." -ForegroundColor Yellow
            Invoke-WebRequest -Uri $dockerInstallerUrl -OutFile $dockerInstallerPath
            Write-Host "Docker Installer downloaded successfully!" -ForegroundColor Green
        }

        # Run the Installer and Wait
        Write-Host "Installing Docker Desktop (this may take a few minutes)..." -ForegroundColor Cyan
        Start-Process -FilePath $dockerInstallerPath -Wait -NoNewWindow

        # Refresh system PATH
        $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine")

        # Validate if Docker is installed
        if (Get-Command docker -ErrorAction SilentlyContinue) {
            Write-Host "Docker installation complete!" -ForegroundColor Green
        } else {
            Write-Host "Docker installation may have failed! Please check manually." -ForegroundColor Red
            return
        }
    }
}

# Run installations
Install-Scoop
Install-Task
Ensure-WSL2-VMP
Install-Docker

# Final Summary
if ($failedInstalls.Count -eq 0) {
    Write-Host "All tools installed successfully!" -ForegroundColor Green
    Write-Host "Running Task setup..." -ForegroundColor Cyan
    task setup
} else {
    Write-Host "Setup completed with errors! The following tools were NOT installed correctly:" -ForegroundColor Red
    $failedInstalls | ForEach-Object { Write-Host "$_" -ForegroundColor Red }
    Write-Host "Please check the errors above and re-run the utility or install the missing tools manually." -ForegroundColor Yellow
}
