#!/usr/bin/env bash
# Double-clickable launcher for the Drag Video Maker.
# Opens the UI in your default browser and prints the server log here.
# Press Ctrl+C — or close this Terminal window — to stop the server.

set -e
cd "$(dirname "$0")"

clear
echo "==============================================="
echo "  Drag Video Maker"
echo "==============================================="
echo

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed."
  echo "Install the LTS build from https://nodejs.org and try again."
  echo
  read -n 1 -s -r -p "Press any key to close this window..."
  exit 1
fi

# Provide pnpm without a separate install.
corepack enable >/dev/null 2>&1 || true

if [ ! -d node_modules ]; then
  echo "First-time setup: installing dependencies (this takes a minute)..."
  pnpm install
  echo
fi

# Open the browser a few seconds after the server has had a chance to start.
( sleep 3 && open "http://localhost:4000" ) &

echo "Server starting at http://localhost:4000"
echo "To stop: press Ctrl+C, or close this Terminal window."
echo

exec pnpm start
