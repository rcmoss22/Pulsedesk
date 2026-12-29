#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

matches="$(git grep -nE 'sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|BEGIN (RSA |OPENSSH )?PRIVATE KEY' -- ':!.env.example' ':!pnpm-lock.yaml' || true)"
if [[ -n "$matches" ]]; then
  echo "$matches"
  echo "Possible secrets found." >&2
  exit 1
fi
echo "No live-looking secrets found in tracked files."
