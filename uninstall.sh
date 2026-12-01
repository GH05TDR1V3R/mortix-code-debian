#!/usr/bin/env bash
# Mortix Code uninstaller — removes the global command only
echo "Removing the global Mortix Code symlink..."
if [ -f "/usr/local/bin/mortix" ]; then
    if [ -w "/usr/local/bin" ]; then
        rm -f /usr/local/bin/mortix
    else
        sudo rm -f /usr/local/bin/mortix
    fi
    echo "Removed /usr/local/bin/mortix."
fi

echo "To delete your private config and keys: rm -rf ~/.config/mortix"
echo "That path is (your home directory)/.config/mortix"
echo "Uninstall finished."