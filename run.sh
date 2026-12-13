#!/usr/bin/env bash
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR"

export PATH="$HOME/.bun/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
PORT=3999

OCCUPIED_PID=$(lsof -ti :$PORT 2>/dev/null)
if [ -n "$OCCUPIED_PID" ]; then
  kill -9 $OCCUPIED_PID 2>/dev/null
  sleep 0.4
fi

if [ ! -d "apps/web/dist" ]; then
  echo "Building PayFlow frontend..."
  bun run build
fi

(sleep 1.2 && open "http://localhost:$PORT") &
bun apps/api/src/bun.ts
