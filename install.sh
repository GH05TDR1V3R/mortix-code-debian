#!/usr/bin/env bash
# Mortix Code — automated installer for Debian / Ubuntu
set -e

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${BLUE}"
echo "   MORTIX CODE"
echo "   Installer for Debian / Ubuntu"
echo -e "${NC}"

SCRIPT_DIR="$(cd "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")" && pwd)"
cd "$SCRIPT_DIR"

# 1. Check Node.js (Node.js 22 LTS is required for the optional rea-agents package)
NODE_MAJOR=0
if command -v node >/dev/null 2>&1; then
    NODE_MAJOR=$(node -v | cut -d'.' -f1 | tr -d 'v')
fi

if [ "$NODE_MAJOR" -lt 22 ]; then
    echo -e "${YELLOW}[!] Node.js 22 LTS is required (current: $(node -v 2>/dev/null || echo 'none')).${NC}"
    echo -e "    Installing Node.js 22 LTS..."
    sudo apt-get update
    sudo apt-get install -y curl ca-certificates gnupg
    curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
    sudo apt-get install -y nodejs
fi

NODE_VERSION=$(node -v)
echo -e "${GREEN}[+] Node.js detected: ${NODE_VERSION}${NC}"

# 2. Install npm dependencies and the optional REA engine
echo -e "${BLUE}[*] Installing Node.js dependencies...${NC}"
npm install

echo -e "${BLUE}[*] Installing optional global REA engine (rea-agents)...${NC}"
sudo npm install -g rea-agents || true
sudo chmod -R a+rX /usr/lib/node_modules/rea-agents 2>/dev/null || true

# 3. Compile TypeScript
echo -e "${BLUE}[*] Compiling TypeScript...${NC}"
npm run build

# 4. Make launchers executable
chmod +x "$SCRIPT_DIR/mortix" "$SCRIPT_DIR/start.sh"

# 5. Global symlink
echo -e "${BLUE}[*] Linking the 'mortix' command into /usr/local/bin...${NC}"
sudo ln -sf "$SCRIPT_DIR/mortix" /usr/local/bin/mortix

# 6. Seed user config from the example file only (never from a real .env)
USER_CONFIG_DIR="$HOME/.config/mortix"
mkdir -p "$USER_CONFIG_DIR"
if [ ! -f "$USER_CONFIG_DIR/.env" ] && [ -f "$SCRIPT_DIR/.env.example" ]; then
    cp "$SCRIPT_DIR/.env.example" "$USER_CONFIG_DIR/.env"
    echo -e "${GREEN}[+] Created $USER_CONFIG_DIR/.env from .env.example — edit it and add only the values you use.${NC}"
fi

echo -e "\n${GREEN}============================================================${NC}"
echo -e "${GREEN}Installation finished.${NC}"
echo -e "${GREEN}Mortix Code is available as a global command.${NC}"
echo -e "Start it from any folder with:"
echo -e "   ${BLUE}mortix${NC}"
echo -e "Edit your private config at:"
echo -e "   ${BLUE}$USER_CONFIG_DIR/.env${NC}   # (your home directory)/.config/mortix/.env"
echo -e "Open the dashboard at http://127.0.0.1:3333 — do not publish that port."
echo -e "============================================================\n"