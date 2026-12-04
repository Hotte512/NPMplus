#!/usr/bin/env bash
# smoke-test.sh IMAGE – startet das Image mit leerem /data und prüft, ob NPMplus samt eigener API-Routen antwortet.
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
# shellcheck disable=SC2086
docker run -d --name "$name" -e TZ=UTC -e DISABLE_IPV6=true -v "$data:/data" -p "127.0.0.1:$port:81" ${SMOKE_DOCKER_ARGS:-} "$image" > /dev/null
status=""
for _ in $(seq 1 60); do
    status=$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{end}}' "$name" 2> /dev/null || echo gone)
    [[ "$(docker inspect -f '{{.State.Running}}' "$name" 2> /dev/null)" == true ]] || fail "container stopped"
    [[ "$status" == healthy ]] && break
    sleep 5
done
[[ "$status" == healthy ]] || fail "not healthy after 5 minutes (status: ${status:-none})"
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
echo "smoke test passed: $image"
