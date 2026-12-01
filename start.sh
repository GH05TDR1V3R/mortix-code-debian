#!/usr/bin/env bash
# Start Mortix Code from the project directory
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR"

if [ ! -d "dist" ]; then
    echo "Building the project for the first time..."
    npm install
    npm run build
fi

exec node dist/index.js "$@"