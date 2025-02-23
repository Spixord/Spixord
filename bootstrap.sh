#!/bin/bash
set -e  # Exit on error

echo "Schwarz Bootstrap Utility"

# Detect OS
OS="$(uname -s)"
ARCH="$(uname -m)"

FAILED_INSTALLS=()

install_homebrew() {
    if ! command -v brew &> /dev/null; then
        echo "Installing Homebrew..."
        if /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"; then
            eval "$(/opt/homebrew/bin/brew shellenv)"
        else
            echo "Failed to install Homebrew."
            FAILED_INSTALLS+=("Homebrew")
        fi
    else
        echo "Homebrew already installed."
    fi
}

install_vfox() {
    if ! command -v vfox &> /dev/null; then
        echo "Installing Vfox..."
        if ! curl -sSL https://raw.githubusercontent.com/version-fox/vfox/main/install.sh | bash; then
            echo "Failed to install Vfox."
            FAILED_INSTALLS+=("Vfox")
        fi
    else
        echo "Vfox already installed."
    fi
}

install_task() {
    if ! command -v task &> /dev/null; then
        echo "Installing Task..."
        if ! sh -c "$(curl --location https://taskfile.dev/install.sh)" -- -d; then
            echo "Failed to install Task."
            FAILED_INSTALLS+=("Task")
        fi
    else
        echo "Task already installed."
    fi
}

install_docker() {
    if ! command -v docker &> /dev/null; then
        echo "Installing Docker..."
        case "$OS" in
            Linux*)
                if ! curl -fsSL https://get.docker.com | bash; then
                    echo "Failed to install Docker."
                    FAILED_INSTALLS+=("Docker")
                fi
                ;;
            Darwin*)
                if ! brew install --cask docker; then
                    echo "Failed to install Docker."
                    FAILED_INSTALLS+=("Docker")
                fi
                ;;
            *)
                echo "Unsupported OS for automatic Docker installation. Install manually."
                FAILED_INSTALLS+=("Docker")
                ;;
        esac
    else
        echo "Docker already installed."
    fi
}

# Install dependencies based on OS
case "$OS" in
    Linux*)
        echo "Detected Linux OS"
        install_vfox
        install_task
        install_docker
        ;;
    Darwin*)
        echo "Detected macOS"
        install_homebrew
        install_vfox
        install_task
        install_docker
        ;;
    *)
        echo "Unsupported OS: $OS"
        exit 1
        ;;
esac

if [ ${#FAILED_INSTALLS[@]} -eq 0 ]; then
    echo "All tools installed successfully. Running Task setup..."
    task setup
else
    echo "Setup completed with errors. The following tools were not installed:"
    for tool in "${FAILED_INSTALLS[@]}"; do
        echo "- $tool"
    done
    echo "Please check the errors above and re-run the utility or install missing tools manually."
fi
