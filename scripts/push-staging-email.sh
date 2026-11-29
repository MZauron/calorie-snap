#!/usr/bin/env bash
# Pushes the staging sign-in email settings (deploy/staging/supabase/config.toml) to the calorie-snap-staging project.
# Asks for the Resend API key without showing it; it is used for this push only and never written to a file.
# `supabase config push` shows each change and asks before writing it.
set -euo pipefail
cd "$(dirname "$0")/.."

REF=lkibxaaortxbookwlhpn
read -rsp "Resend API key (starts with re_, not shown): " RESEND_API_KEY; echo
case "$RESEND_API_KEY" in re_*) ;; *) echo "That doesn't look like a Resend API key (re_…)." >&2; exit 1 ;; esac
export RESEND_API_KEY

npx supabase config push --workdir deploy/staging --project-ref "$REF"
unset RESEND_API_KEY
echo "Done. Try signing in on https://web-staging-faf58afa.up.railway.app with your Resend account's address."
