#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../backend"

if [ -d ".venv" ] && ! .venv/bin/python -c "import sys" >/dev/null 2>&1; then
  echo "backend .venv is not executable on this machine; recreating it"
  rm -rf .venv
fi

if [ ! -x ".venv/bin/oilstress" ]; then
  python3 -m venv .venv
  .venv/bin/pip install -e '.[dev]'
fi

.venv/bin/oilstress validate-config
.venv/bin/oilstress scheduled-refresh
.venv/bin/oilstress source-status
