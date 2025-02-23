#!/bin/bash
set -e  # Exit on error

echo "Schwarz Bootstrap Utility"

# Detect OS
OS="$(uname -s)"
ARCH="$(uname -m)"

install_homebrew() {
    if ! command -v brew &> /dev/null; then
        echo "📦 Installing Homebrew..."
        /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
        eval "$(/opt/homebrew/bin/brew shellenv)"
    else
        echo "✅ Homebrew already installed!"
    fi
}

install_vfox() {
    if ! command -v vfox &> /dev/null; then
        echo "📦 Installing Vfox..."
        curl -sSL https://raw.githubusercontent.com/version-fox/vfox/main/install.sh | bash
    else
        echo "✅ Vfox already installed!"
    fi
}

install_task() {
    if ! command -v task &> /dev/null; then
        echo "📦 Installing Task..."
        sh -c "$(curl --location https://taskfile.dev/install.sh)" -- -d
    else
        echo "✅ Task already installed!"
    fi
}

install_docker() {
    if ! command -v docker &> /dev/null; then
        echo "📦 Installing Docker..."
        case "$OS" in
            Linux*)
                curl -fsSL https://get.docker.com | bash
                ;;
            Darwin*)
                brew install --cask docker
                ;;
            *)
                echo "⚠️ Unsupported OS for automatic Docker installation. Install manually."
                ;;
        esac
    else
        echo "✅ Docker already installed!"
    fi
}

# Install dependencies based on OS
case "$OS" in
    Linux*)
        echo "🟢 Detected Linux OS"
        install_vfox
        install_task
        install_docker
        ;;
    Darwin*)
        echo "🟢 Detected macOS"
        install_homebrew
        install_vfox
        install_task
        install_docker
        ;;
    *)
        echo "⚠️ Unsupported OS: $OS"
        exit 1
        ;;
esac

echo "✅ Bootstrap complete! Running Task setup..."
task setup
