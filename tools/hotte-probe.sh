#!/usr/bin/env bash
# hotte-probe.sh BERICHT – prüft Upstream gegen die eigenen Features und schreibt einen Bericht (Markdown).
#
# Erwartet im aktuellen Repository den Feature-Branch und das Remote „upstream“ (develop und Tags geholt) sowie
# FEATURES_BRANCH, FEATURES_BASE und UPSTREAM in der Umgebung. Ermittelt:
#   - neue Upstream-Commits, die in den Features noch fehlen (inhaltsgleiche zählen als vorhanden),
#     davon sicherheitsrelevante nach Stichworten (zeitnah übernehmen!)
#   - ob sich die Feature-Commits ohne Konflikt auf das aktuelle develop setzen lassen
#   - ob das neueste Release die Basis enthält, also ein Wechsel auf BASE=release möglich wäre
# Schreibt außerdem SECURITY (Hashes, eine Zeile je Commit), NEW_COUNT, REPLAY_OK und RELEASE_READY nach
# $GITHUB_OUTPUT, falls gesetzt.
set -euo pipefail
report=$1
here=$(cd "$(dirname "$0")" && pwd)
features="origin/$FEATURES_BRANCH"
develop=upstream/develop
security_re='secur|cve|vuln|xss|csrf|ssrf|inject|sanitiz|escap|bypass|traversal|privilege|permission|auth|token|oidc|jwt|password|session|cookie|revoke|tls|ssl|crypt|cert|header|crowdsec|appsec|waf|expose'
version_re='(update|bump|upgrade).*(nginx|openssl|libressl|lua|alpine|node|python|crowdsec|curl|zlib|pcre|modsecurity|quictls|boringssl|aws-lc)|dep updates'

mapfile -t new < <(git log --no-merges --cherry-pick --right-only --format='%H' "$features...$develop")
sec=() ver=()
for c in "${new[@]}"; do
    s=$(git log -1 --format=%s "$c")
    if grep -qiE "$security_re" <<< "$s"; then sec+=("$c"); elif grep -qiE "$version_re" <<< "$s"; then ver+=("$c"); fi
done
line() { git log -1 --format="- \`%h\` %cs %s" "$1"; }

work=$(mktemp -d)
git worktree add -q --detach "$work" "$develop"
replay_ok=true
if ! (cd "$work" && REPLAY_ABORT=1 REPLAY_REPORT="$work.conflict" "$here/hotte-replay.sh" "$FEATURES_BASE" "$features" "$develop" > /dev/null 2>&1); then
    replay_ok=false
fi
git worktree remove --force "$work"

release=$(git tag --list '20*' --sort=-creatordate | head -n1)
release_ready=false
missing=""
if [[ -n "$release" ]]; then
    missing=$(git rev-list --no-merges --cherry-pick --left-only --count "$FEATURES_BASE...$release")
    # wenige fehlende Commits: inhaltlich leicht geänderte beim Neuschreiben von develop
    [[ "$missing" -le 10 ]] && release_ready=true
fi

{
    echo "Stand: upstream \`develop\` $(git log -1 --format='%h vom %cs' "$develop"), Features auf \`$(echo "$FEATURES_BASE" | cut -c1-8)\`."
    echo
    echo "## Sicherheitsrelevant (${#sec[@]})"
    echo
    if ((${#sec[@]})); then
        echo "Nach Stichworten erkannt, bitte prüfen und zeitnah übernehmen:"
        echo
        for c in "${sec[@]}"; do line "$c"; done
    else
        echo "Keine neuen Commits mit sicherheitsrelevanten Stichworten."
    fi
    echo
    echo "## Versions-Updates (${#ver[@]})"
    echo
    for c in "${ver[@]}"; do line "$c"; done
    ((${#ver[@]})) || echo "Keine."
    echo
    echo "## Übrige neue Commits ($((${#new[@]} - ${#sec[@]} - ${#ver[@]})))"
    echo
    echo "<details><summary>anzeigen</summary>"
    echo
    for c in "${new[@]}"; do
        [[ " ${sec[*]} ${ver[*]} " == *" $c "* ]] || line "$c"
    done
    echo
    echo "</details>"
    echo
    echo "## Features auf aktuellem develop"
    echo
    if $replay_ok; then
        echo "Alle Feature-Commits lassen sich ohne Konflikt übernehmen (\`tools/hotte-replay.sh\`)."
    else
        echo "Konflikt beim Übernehmen, erster betroffener Commit und Dateien:"
        echo
        echo '```'
        cat "$work.conflict" 2> /dev/null || echo "(keine Details)"
        echo '```'
    fi
    echo
    echo "## Release-Channel"
    echo
    if [[ -z "$release" ]]; then
        echo "Kein Upstream-Release gefunden."
    elif $release_ready; then
        echo "Das neueste Release \`$release\` enthält die Basis der Features (bis auf $missing Commits). Ein Wechsel auf \`BASE=release\` ist vermutlich möglich, siehe docs/development.md."
    else
        echo "Das neueste Release \`$release\` enthält die Basis noch nicht ($missing Commits fehlen), \`BASE=release\` ist noch nicht möglich."
    fi
} > "$report"
rm -f "$work.conflict"

if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
    {
        echo "new_count=${#new[@]}"
        echo "replay_ok=$replay_ok"
        echo "release_ready=$release_ready"
        echo "security<<EOF_SECURITY"
        for c in "${sec[@]}"; do echo "$c"; done
        echo "EOF_SECURITY"
    } >> "$GITHUB_OUTPUT"
fi
echo "${#new[@]} new upstream commits, ${#sec[@]} security relevant, replay ok: $replay_ok, release ready: $release_ready"
