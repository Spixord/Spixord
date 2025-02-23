# Enable TLS for secure downloads
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

Write-Host "Schwarz Bootstrap Utility for Windows" -ForegroundColor Cyan

# Detect Windows Version
$OS = (Get-CimInstance Win32_OperatingSystem).Caption
Write-Host "🟢 Detected OS: $OS" -ForegroundColor Green

# Function to install Scoop (Windows package manager)
function Install-Scoop {
    if (-not (Get-Command scoop -ErrorAction SilentlyContinue)) {
        Write-Host "📦 Installing Scoop..." -ForegroundColor Yellow
        Invoke-RestMethod -Uri https://get.scoop.sh | Invoke-Expression
    } else {
        Write-Host "✅ Scoop already installed!" -ForegroundColor Green
    }
}

# Function to install Vfox
function Install-Vfox {
    if (-not (Get-Command vfox -ErrorAction SilentlyContinue)) {
        Write-Host "📦 Installing Vfox..." -ForegroundColor Yellow
        Invoke-RestMethod https://vfox.sh/install.ps1 | Invoke-Expression
    } else {
        Write-Host "✅ Vfox already installed!" -ForegroundColor Green
    }
}

# Function to install Task
function Install-Task {
    if (-not (Get-Command task -ErrorAction SilentlyContinue)) {
        Write-Host "📦 Installing Task..." -ForegroundColor Yellow
        scoop install task
    } else {
        Write-Host "✅ Task already installed!" -ForegroundColor Green
    }
}

# Function to install Docker Desktop
function Install-Docker {
    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
        Write-Host "📦 Installing Docker Desktop..." -ForegroundColor Yellow
        winget install --id Docker.DockerDesktop -e
    } else {
        Write-Host "✅ Docker already installed!" -ForegroundColor Green
    }
}

# Run installations
Install-Scoop
Install-Vfox
Install-Task
Install-Docker

Write-Host "✅ Bootstrap complete! Running Task setup..." -ForegroundColor Green
task setup
