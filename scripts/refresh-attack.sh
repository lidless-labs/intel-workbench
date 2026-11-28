#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TARGET="$ROOT/src/data/attack-enterprise.json"
SOURCE_URL="https://raw.githubusercontent.com/mitre-attack/attack-stix-data/master/enterprise-attack/enterprise-attack.json"
DOWNLOAD=""
OUTPUT=""
cleanup() {
  rm -f "$DOWNLOAD" "$OUTPUT"
}
trap cleanup EXIT
DOWNLOAD="$(mktemp)"
OUTPUT="$(mktemp "${TARGET}.XXXXXX")"

curl --fail --silent --show-error --location --retry 3 --max-time 300 "$SOURCE_URL" --output "$DOWNLOAD"
jq -f "$ROOT/scripts/slim-attack.jq" "$DOWNLOAD" > "$OUTPUT"

# Guard against a truncated source or accidental broadening of the slim format.
if ! jq -e '(.attackVersion | type == "string" and length > 0)
  and (.tactics | type == "array" and length >= 15)
  and (.techniques | type == "array" and length > 600)
  and (([.techniques[].tactics[]] - [.tactics[].shortname]) | length == 0)' "$OUTPUT" >/dev/null; then
  printf 'Refusing ATT&CK refresh: output failed the version, tactic, technique count or tactic reference checks\n' >&2
  exit 1
fi

new_size="$(wc -c < "$OUTPUT")"
old_size=0
if [[ -f "$TARGET" ]]; then
  old_size="$(wc -c < "$TARGET")"
fi
if (( new_size < 200000 || (old_size > 0 && new_size * 2 < old_size) )); then
  printf 'Refusing ATT&CK refresh: output size %s bytes is empty or much smaller than prior size %s bytes\n' "$new_size" "$old_size" >&2
  exit 1
fi

chmod 0644 "$OUTPUT"
mv "$OUTPUT" "$TARGET"
