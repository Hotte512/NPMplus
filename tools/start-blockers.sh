#!/usr/bin/env bash
# start-blockers.sh SRC – findet Startsperren von NPMplus, die von vorhandenen Daten unter /data abhängen.
#
# NPMplus hält beim Start mit „sleep inf“ an, wenn es Dateien an einem veralteten Ort findet (z. B. GeoIP-Datenbanken
# unter /data/goaccess/geoip seit 12/2026). Bestehende Installationen bleiben dann nach einem Update ohne Oberfläche.
# Neue Sperren dieser Art (Bedingung erwähnt /data) müssen im Installer migriert und danach in
# tools/start-blockers.known eingetragen werden. Ausgabe: neue Sperren, Exit 1, wenn es welche gibt.
set -euo pipefail
src=${1:?usage: start-blockers.sh SRC}
known="$(dirname "$0")/start-blockers.known"
found=$(awk '/^[[:space:]]*(el)?if /{cond=$0} /sleep inf/{ if (cond ~ /\/data/) {gsub(/^[[:space:]]+|[[:space:]]+$/,"",cond); print cond} }' \
    "$src"/rootfs/usr/local/bin/*.sh | sort -u)
new=$(comm -23 <(printf '%s\n' "$found") <(grep -v '^#' "$known" | sed '/^$/d' | sort -u))
if [[ -n "$new" ]]; then
    printf '%s\n' "$new"
    exit 1
fi
