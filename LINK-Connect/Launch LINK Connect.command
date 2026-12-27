#!/bin/bash
set -e
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Please install Node.js 22.13 or later (Node 24 LTS recommended)."
  read -r -p "Press Enter to close."
  exit 1
fi
if [ ! -d node_modules ]; then npm ci; fi
npm run setup
(sleep 4; open http://localhost:3000) &
export NEXT_TELEMETRY_DISABLED=1
npm run dev
