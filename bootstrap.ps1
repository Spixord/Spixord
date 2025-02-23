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

# Function to install Docker Desktop
function Install-Docker {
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

# Prompt user for PostgreSQL passwords
$superPassword = Read-Host "Enter superuser password"
$servicePassword = Read-Host "Enter service password"

# Save the password values for later use in a .env file (adjust file path as needed)
$envContent = @"
SUPERUSER_PASSWORD=$superPassword
SERVICE_PASSWORD=$servicePassword
"@
$envFilePath = "$env:TEMP\myapp.env"
$envContent | Out-File -FilePath $envFilePath -Encoding UTF8
Write-Host "Environment file saved at $envFilePath" -ForegroundColor Green

# Function to install PostgreSQL 17.4
function Install-PostgreSQL {
    if (-not (Command-Exists "psql")) {
        Write-Host "Checking for existing PostgreSQL installer..." -ForegroundColor Yellow
        $pgInstallerPath = "$env:TEMP\postgresql-17.4-windows.exe"

        if (-not (Test-Path $pgInstallerPath)) {
            Write-Host "Downloading PostgreSQL 17.4 installer..." -ForegroundColor Yellow
            $pgInstallerUrl = "https://sbp.enterprisedb.com/getfile.jsp?fileid=1259402"

            try {
                Invoke-WebRequest -Uri $pgInstallerUrl -OutFile $pgInstallerPath
                Write-Host "PostgreSQL 17.4 downloaded successfully." -ForegroundColor Green
            } catch {
                Write-Host "Failed to download PostgreSQL 17.4." -ForegroundColor Red
                $failedInstalls += "PostgreSQL 17.4"
                return
            }
        } else {
            Write-Host "PostgreSQL 17.4 installer already exists. Skipping download." -ForegroundColor Green
        }

        Write-Host "Installing PostgreSQL 17.4..." -ForegroundColor Yellow
        try {
            # Run the installer using the call operator (&) with user-provided passwords
            & "$pgInstallerPath" --unattendedmodeui minimal --mode unattended --superpassword $superPassword --servicename "postgreSQL" --servicepassword $servicePassword --serverport 5432

            if (Command-Exists "psql") {
                Write-Host "PostgreSQL 17.4 installed successfully." -ForegroundColor Green
            } else {
                throw "PostgreSQL installation failed. 'psql' command not found."
            }
        } catch {
            Write-Host "Failed to install PostgreSQL 17.4." -ForegroundColor Red
            $failedInstalls += "PostgreSQL 17.4"
        }
    } else {
        Write-Host "PostgreSQL already installed." -ForegroundColor Green
    }
}

# Run installations
Install-Scoop
Install-Vfox
Install-Task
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
