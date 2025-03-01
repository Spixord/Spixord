# Enable TLS for secure downloads
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

Write-Host "Schwarz Bootstrap Utility for Windows" -ForegroundColor Cyan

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

# Function to install Vfox
function Install-Vfox {
    if (-not (Command-Exists "vfox")) {
        Write-Host "Installing Vfox..." -ForegroundColor Yellow
        try {
            scoop install vfox
            Write-Host "Vfox installed successfully." -ForegroundColor Green
        } catch {
            Write-Host "Failed to install Vfox." -ForegroundColor Red
            $failedInstalls += "Vfox"
        }
    } else {
        Write-Host "Vfox already installed." -ForegroundColor Green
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

# Function to enable Virtual Machine Platform and ensure WSL2 is ready
function Enable-WSL2 {
    Write-Host "Checking Windows Subsystem for Linux (WSL2) support..." -ForegroundColor Yellow

    # Ensure WSL is installed
    if (-not (wsl.exe --version 2>&1 | Select-String "WSL version")) {
        Write-Host "WSL is not installed. Installing WSL..." -ForegroundColor Yellow
        wsl.exe --install --no-distribution
        Write-Host "WSL installed successfully!" -ForegroundColor Green
    } else {
        Write-Host "WSL is already installed." -ForegroundColor Green
    }

    # Check if "Virtual Machine Platform" is enabled
    $vmPlatformStatus = Get-WindowsOptionalFeature -FeatureName "VirtualMachinePlatform" -Online
    if ($vmPlatformStatus.State -ne "Enabled") {
        Write-Host "Enabling Virtual Machine Platform..." -ForegroundColor Yellow
        try {
            Enable-WindowsOptionalFeature -Online -FeatureName "VirtualMachinePlatform" -NoRestart -All
            Write-Host "Virtual Machine Platform enabled." -ForegroundColor Green
        } catch {
            Write-Host "Failed to enable Virtual Machine Platform." -ForegroundColor Red
            $failedInstalls += "Virtual Machine Platform"
        }
    } else {
        Write-Host "Virtual Machine Platform is already enabled." -ForegroundColor Green
    }

    # Enable WSL 2 feature
    $wslFeatureStatus = Get-WindowsOptionalFeature -FeatureName "Microsoft-Windows-Subsystem-Linux" -Online
    if ($wslFeatureStatus.State -ne "Enabled") {
        Write-Host "Enabling Windows Subsystem for Linux..." -ForegroundColor Yellow
        try {
            Enable-WindowsOptionalFeature -Online -FeatureName "Microsoft-Windows-Subsystem-Linux" -NoRestart -All
            Write-Host "Windows Subsystem for Linux enabled." -ForegroundColor Green
        } catch {
            Write-Host "Failed to enable WSL." -ForegroundColor Red
            $failedInstalls += "WSL"
        }
    } else {
        Write-Host "WSL is already enabled." -ForegroundColor Green
    }

    # Ensure virtualization is enabled in BIOS
    Write-Host "Checking virtualization support..." -ForegroundColor Yellow
    $cpuInfo = Get-CimInstance Win32_Processor
    if ($cpuInfo.VirtualizationFirmwareEnabled -ne $true) {
        Write-Host "Virtualization is not enabled in BIOS. Please enable it manually in BIOS settings." -ForegroundColor Red
        Write-Host "Refer to https://aka.ms/enablevirtualization for more details." -ForegroundColor Cyan
        $failedInstalls += "BIOS Virtualization"
    } else {
        Write-Host "Virtualization is enabled in BIOS." -ForegroundColor Green
    }
}

function Install-Docker {
    Write-Host "Installing Docker..." -ForegroundColor Yellow

    # Check if Docker is already installed
    if (Get-Command docker -ErrorAction SilentlyContinue) {
        Write-Host "Docker is already installed." -ForegroundColor Green
    } else {
        # Install Docker Desktop (modify the installer path if needed)
        Write-Host "Downloading and installing Docker Desktop..."
        Start-Process -FilePath "winget" -ArgumentList "install --id=Microsoft.DockerDesktop --source=winget --accept-package-agreements --accept-source-agreements" -Wait -NoNewWindow
    }

    # Ensure WSL2 is enabled
    Write-Host "Ensuring WSL2 and Virtual Machine Platform are enabled..."
    wsl --install --no-distribution 2>$null
    Enable-WindowsOptionalFeature -Online -FeatureName VirtualMachinePlatform -NoRestart
    Enable-WindowsOptionalFeature -Online -FeatureName Microsoft-Windows-Subsystem-Linux -NoRestart

    # Restart the system if required
    $pendingReboot = (Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager" -Name PendingFileRenameOperations -ErrorAction SilentlyContinue)
    if ($pendingReboot) {
        Write-Host "A system restart is required. Please restart and rerun the script." -ForegroundColor Red
        exit 1
    }

    # Start Docker Desktop
    Write-Host "Starting Docker Desktop..."
    Start-Process -FilePath "C:\Program Files\Docker\Docker\Docker Desktop.exe" -NoNewWindow
}

# Function to check if Docker Daemon is ready and suppress warnings
function Wait-For-Docker {
    Write-Host "Waiting for Docker Daemon to start..." -ForegroundColor Yellow
    $retryCount = 0
    $maxRetries = 30

    while ($retryCount -lt $maxRetries) {
        try {
            # Redirect stderr (2) to null to suppress warnings
            $dockerInfo = docker info 2>$null
            if ($dockerInfo) {
                Write-Host "Docker Daemon is ready!" -ForegroundColor Green
                return $true
            }
        } catch {
            # Ignore errors and continue waiting
        }

        Start-Sleep -Seconds 5
        $retryCount++
    }

    Write-Host "Docker Daemon failed to start within the timeout period." -ForegroundColor Red
    return $false
}

# Function to install PostgreSQL 17.4
function Install-PostgreSQL {
    if (-not (Command-Exists "psql")) {
        Write-Host "Installing PostgreSQL 17.4 with Scoop..." -ForegroundColor Yellow
        try {
            scoop install postgresql@17.4
            Write-Host "PostgreSQL 17.4 installed via Scoop." -ForegroundColor Green
        } catch {
            Write-Host "Failed to install PostgreSQL via Scoop." -ForegroundColor Red
            $failedInstalls += "PostgreSQL 17.4"
            return
        }
    } else {
        Write-Host "PostgreSQL already installed." -ForegroundColor Green
    }

    $pgBin = "$env:USERPROFILE\scoop\apps\postgresql\current\bin"
    $pgData = "$env:USERPROFILE\scoop\apps\postgresql\current\data"

    # Ensure the data directory exists; if not, create and initialize it
    if (-not (Test-Path $pgData)) {
        Write-Host "Initializing PostgreSQL data directory at $pgData ..." -ForegroundColor Yellow
        New-Item -ItemType Directory -Force -Path $pgData | Out-Null

        # Initialize the data directory using initdb.
        & "$pgBin\initdb.exe" -D $pgData
        Write-Host "PostgreSQL data directory initialized." -ForegroundColor Green
    } else {
        Write-Host "PostgreSQL data directory already exists. Skipping initialization." -ForegroundColor Green
    }

    # Start PostgreSQL in the foreground for testing (runs in the current window)
    Write-Host "Starting PostgreSQL server..." -ForegroundColor Yellow
    Start-Process -FilePath "$pgBin\postgres.exe" -ArgumentList "-D", $pgData -WindowStyle Hidden

    # Optionally, to register PostgreSQL as a Windows service using pg_ctl
    Write-Host "Do you want to register PostgreSQL as a Windows service? (Y/N)"
    $registerService = Read-Host

    if ($registerService -match "^[Yy]") {
        # Ensure sudo is installed via Scoop
        if (-not (Command-Exists "sudo")) {
            Write-Host "Installing sudo with Scoop..." -ForegroundColor Yellow
            scoop install sudo
        }
        Write-Host "Registering PostgreSQL as a Windows service..." -ForegroundColor Yellow
        Push-Location $pgBin
        try {
            & sudo pg_ctl.exe register -N PostgreSQL -D $pgData -S auto
            Write-Host "PostgreSQL registered as a Windows service." -ForegroundColor Green
        } catch {
            Write-Host "Failed to register PostgreSQL as a Windows service." -ForegroundColor Red
            $failedInstalls += "PostgreSQL Service"
        }
        Pop-Location
    }
}

# Run installations
Install-Scoop
Install-Vfox
Install-Task
Install-Docker

# Wait for Docker Daemon to be fully up and running
if (Wait-For-Docker) {
    Write-Host "Docker is ready. Proceeding with the setup..." -ForegroundColor Cyan
} else {
    Write-Host "Exiting due to Docker startup failure." -ForegroundColor Red
    exit 1
}

Install-PostgreSQL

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
