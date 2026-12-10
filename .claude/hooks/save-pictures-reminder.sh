#!/usr/bin/env bash
# UserPromptSubmit hook: when Ari's message carries a picture, remind Claude to save it
# to the repo in the same turn (rule in CLAUDE.md, added 2026-12-06).
# Detection: an image block or image path anywhere in the hook payload, or an
# "[Image" / image-file mention in the prompt text. Logs only yes/no and the payload's
# top-level keys (never the prompt) so we can check whether pictures are visible here.
set -uo pipefail
payload="$(cat)"
LOG="${CLAUDE_PROJECT_DIR:-.}/.claude/hooks/save-pictures-reminder.log"

found=no
if printf '%s' "$payload" | jq -e '
  [.. | objects | select((.type? // "") == "image")] | length > 0
' >/dev/null 2>&1; then
  found=yes
elif printf '%s' "$payload" | jq -r '.prompt // ""' 2>/dev/null \
  | grep -Eqi '\[Image|\.(png|jpe?g|webp|heic|gif)\b'; then
  found=yes
fi

keys="$(printf '%s' "$payload" | jq -r 'keys | join(",")' 2>/dev/null || echo '?')"
printf '%s found=%s keys=%s\n' "$(date -u +%FT%TZ)" "$found" "$keys" >> "$LOG" 2>/dev/null || true

if [[ "$found" == yes ]]; then
  jq -n '{hookSpecificOutput: {hookEventName: "UserPromptSubmit", additionalContext:
    "This message has a picture. Per CLAUDE.md, save it in the repo this turn: the step'"'"'s refs/ folder (Wave 1: design/kitchen-w1/refs/), named with the date, and list it in that folder'"'"'s README.md with Ari'"'"'s words quoted exactly. A rejected mock goes in refs/rejected/. Keep Ari said apart from Claude'"'"'s reading in the notes."}}'
fi
exit 0
