#!/usr/bin/env bash
# Saves the Anthropic API key in Railway (service "web", environment "staging") and in .env.local (gitignored) for
# `npm run compare:photos`. The key is typed without being shown and is never printed or put on a command line.
# It starts nothing: staging stays on the fakes until VISION_MODE and AI_MODE are set to live.
set -euo pipefail
cd "$(dirname "$0")/.."

git check-ignore -q .env.local || { echo ".env.local isn't gitignored: stopping." >&2; exit 1; }
read -rsp "Anthropic API key (starts with sk-ant-, not shown): " key; echo
case "$key" in
  sk-ant-admin*) echo "That's an Admin key. Make a normal API key instead." >&2; exit 1 ;;
  sk-ant-*) ;;
  *) echo "That doesn't look like an Anthropic API key (sk-ant-…)." >&2; exit 1 ;;
esac

printf '%s' "$key" | railway variable set ANTHROPIC_API_KEY --stdin --service web --environment staging --skip-deploys --json >/dev/null
echo "Saved in Railway staging."

umask 077
new=".env.key-$$.local" # matches .gitignore's .env*.local
trap 'rm -f "$new"' EXIT
if [ -f .env.local ]; then grep -v '^ANTHROPIC_API_KEY=' .env.local > "$new" || true; fi
printf 'ANTHROPIC_API_KEY=%s\n' "$key" >> "$new"
mv "$new" .env.local
unset key
echo "Saved in .env.local. Done."
