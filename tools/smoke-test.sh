#!/usr/bin/env bash
# smoke-test.sh IMAGE – startet das Image mit leerem /data und prüft, ob NPMplus samt eigener API-Routen antwortet.
# SMOKE_PREV_IMAGE=<Image>: Update-Test, das ältere Image legt /data zuerst an (Migrationen, Startsperren).
set -euo pipefail
image=$1
name=npmplus-smoke-$$
data=$(mktemp -d)
port=${SMOKE_PORT:-18181}
cleanup() {
    docker rm -f "$name" > /dev/null 2>&1 || true
    rm -rf "$data" 2> /dev/null || sudo rm -rf "$data" 2> /dev/null || true
}
trap cleanup EXIT
fail() {
    echo "::error::smoke test: $1"
    docker logs --tail 200 "$name" 2>&1 || true
    exit 1
}
# SMOKE_DOCKER_ARGS: zusätzliche Optionen für docker run (z. B. ein CA-Zertifikat hinter einem Proxy)
start() {
    local img=$1 status=""
    # shellcheck disable=SC2086
    docker run -d --name "$name" -e TZ=UTC -e DISABLE_IPV6=true -v "$data:/data" -p "127.0.0.1:$port:81" ${SMOKE_DOCKER_ARGS:-} "$img" > /dev/null
    for _ in $(seq 1 60); do
        status=$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{end}}' "$name" 2> /dev/null || echo gone)
        [[ "$(docker inspect -f '{{.State.Running}}' "$name" 2> /dev/null)" == true ]] || fail "container stopped ($img)"
        [[ "$status" == healthy ]] && return 0
        sleep 5
    done
    fail "not healthy after 5 minutes (status: ${status:-none}, $img)"
}
if [[ -n "${SMOKE_PREV_IMAGE:-}" ]]; then
    start "$SMOKE_PREV_IMAGE"
    docker rm -f "$name" > /dev/null
    echo "previous image started, now the new one on the same /data: $SMOKE_PREV_IMAGE"
fi
start "$image"
api() { curl -sk -o /dev/null -w '%{http_code}' "https://127.0.0.1:$port$1"; }
code=$(api /api)
[[ "$code" == 200 ]] || fail "/api answered $code"
# eigene Routen müssen geladen sein (ohne Anmeldung 401, nicht 404/500)
for path in /api/crowdsec/status /api/unifi-dns/status /api/nginx/proxy-hosts; do
    code=$(api "$path")
    [[ "$code" == 401 ]] || fail "$path answered $code (expected 401)"
done
if docker logs "$name" 2>&1 | grep -E '(^|\s)(error|Error|ERROR)\b' | grep -v -i 'no error' > /dev/null; then
    echo "::warning::smoke test: errors in the container log"
    docker logs "$name" 2>&1 | grep -E '(^|\s)(error|Error|ERROR)\b' | head -20
fi
echo "smoke test passed: $image${SMOKE_PREV_IMAGE:+ (update from $SMOKE_PREV_IMAGE)}"
