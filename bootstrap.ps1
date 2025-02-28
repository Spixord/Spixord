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

function Install-Doppler {
    if (-not (Command-Exists "doppler")) {
        Write-Host "Installing Doppler CLI..." -ForegroundColor Yellow
        try {
            scoop bucket add doppler https://github.com/DopplerHQ/scoop-doppler.git
            scoop install doppler
            Write-Host "Doppler CLI installed successfully." -ForegroundColor Green
        } catch {
            Write-Host "Failed to install Doppler CLI." -ForegroundColor Red
            $failedInstalls += "Doppler CLI"
            return
        }
    } else {
        Write-Host "Doppler CLI already installed." -ForegroundColor Green
    }

    # Checking if the token is already set and valid
    Write-Host "Checking Doppler authentication..." -ForegroundColor Yellow
    $dopplerStatus = doppler run --project schwarz-web --config dev -- echo "Token is valid" 2>$null

    if (-not $dopplerStatus) {
        Write-Host "Doppler token not found or invalid." -ForegroundColor Red
        $DOPPLER_TOKEN = Read-Host "Please enter the development service token"

        if (-not $DOPPLER_TOKEN) {
            Write-Host "Error: No token provided. Exiting setup." -ForegroundColor Red
            exit 1
        }

        doppler configure set token $DOPPLER_TOKEN --scope=./
        if ($LASTEXITCODE -ne 0) {
            Write-Host "Failed to set Doppler token. Please check your token and try again." -ForegroundColor Red
            exit 1
        } else {
            Write-Host "Doppler token configured successfully!" -ForegroundColor Green
        }
    } else {
        Write-Host "Doppler token already configured and valid." -ForegroundColor Green
    }

    Write-Host "Fetching environment variables from Doppler..." -ForegroundColor Cyan
    doppler setup --project schwarz-web --config dev
}

# Function to install Docker Desktop
function Install-Docker {
    # Ensure WSL is updated before proceeding
    Write-Host "Updating WSL before installing Docker..." -ForegroundColor Yellow
    wsl.exe --update

    if (-not (Command-Exists "docker")) {
        Write-Host "Installing Docker Desktop..." -ForegroundColor Yellow
        try {
            winget install --id Docker.DockerDesktop -e --accept-source-agreements
            Write-Host "Docker installed successfully." -ForegroundColor Green
        } catch {
            Write-Host "Failed to install Docker Desktop." -ForegroundColor Red
            $failedInstalls += "Docker"
        }
    } else {
        Write-Host "Docker already installed." -ForegroundColor Green
    }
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
Install-Doppler
Install-Docker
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
