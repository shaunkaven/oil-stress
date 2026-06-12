#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"

cd "$ROOT_DIR/backend"
if [ -d ".venv" ] && ! .venv/bin/python -c "import sys" >/dev/null 2>&1; then
  echo "backend .venv is not executable on this machine; recreating it"
  rm -rf .venv
fi

if [ ! -x ".venv/bin/uvicorn" ]; then
  python3 -m venv .venv
  .venv/bin/pip install -e '.[dev]'
fi

cd "$ROOT_DIR/frontend"
if [ ! -d "node_modules" ]; then
  npm install
fi

cleanup() {
  if [ -n "${API_PID:-}" ]; then
    kill "$API_PID" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT INT TERM

cd "$ROOT_DIR/backend"
.venv/bin/uvicorn oilstress.api.app:create_app --factory --host 127.0.0.1 --port 8710 &
API_PID=$!

cd "$ROOT_DIR/frontend"
npm run dev
