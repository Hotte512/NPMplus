#!/usr/bin/env bash
# hotte-probe.sh BERICHT – prüft Upstream gegen die eigenen Features und schreibt einen Bericht (Markdown).
#
# Erwartet im aktuellen Repository den Feature-Branch und das Remote „upstream“ (develop und Tags geholt) sowie
# FEATURES_BRANCH, FEATURES_BASE und UPSTREAM in der Umgebung. Ermittelt:
#   - neue Upstream-Commits, die in den Features noch fehlen (inhaltsgleiche zählen als vorhanden),
#     davon sicherheitsrelevante nach Stichworten (zeitnah übernehmen!)
#   - ob sich die Feature-Commits ohne Konflikt auf das aktuelle develop setzen lassen
#   - ob das neueste Release die Basis enthält, also ein Wechsel auf BASE=release möglich wäre
#   - ob eine Beta nach dem neuesten Release aus der neuen Linie stammt (ein Release kündigt sich an)
# Schreibt außerdem SECURITY (Hashes, eine Zeile je Commit), NEW_COUNT, REPLAY_OK, RELEASE_READY, RELEASE (Tag,
# wenn bereit) und BETA (Tag, wenn aus der neuen Linie) nach $GITHUB_OUTPUT, falls gesetzt.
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

# Upstream-Tags: Releases JJJJ-MM-TT-rN, Betas JJJJ-MM-TT-bN
newest_tag() { git tag --list '20*' --sort=-creatordate | grep -E "^20[0-9]{2}-[0-9]{2}-[0-9]{2}-$1[0-9]+\$" | head -n1 || true; }
tag_time() { git for-each-ref --format='%(creatordate:unix)' "refs/tags/$1"; }
# Commits der Feature-Basis, die einem Tag fehlen (inhaltsgleiche zählen als vorhanden)
missing_in() { git rev-list --no-merges --cherry-pick --left-only --count "$FEATURES_BASE...$1"; }
release=$(newest_tag r)
release_ready=false
missing=""
if [[ -n "$release" ]]; then
    missing=$(missing_in "$release")
    # wenige fehlende Commits: inhaltlich leicht geänderte beim Neuschreiben von develop
    [[ "$missing" -le 10 ]] && release_ready=true
fi
# Beta nach dem neuesten Release, die der Basis deutlich näher ist als das Release: stammt aus der neuen Linie
beta=$(newest_tag b)
beta_new=false
beta_missing=""
if [[ -n "$beta" && -n "$release" ]] && ! $release_ready &&
    [[ $(tag_time "$beta") -gt $(tag_time "$release") ]]; then
    beta_missing=$(missing_in "$beta")
    ((beta_missing * 2 < missing)) && beta_new=true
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
    if $beta_new; then
        echo
        echo "**Beta aus der neuen Linie:** \`$beta\` vom $(git for-each-ref --format='%(creatordate:short)' "refs/tags/$beta") (der Basis fehlen $beta_missing Commits). Upstream bereitet vermutlich ein Release vor; bisher folgte es etwa eine Woche nach der Beta."
    fi
} > "$report"
rm -f "$work.conflict"

if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
    {
        echo "new_count=${#new[@]}"
        echo "replay_ok=$replay_ok"
        echo "release_ready=$release_ready"
        echo "release=$($release_ready && echo "$release" || true)"
        echo "beta=$($beta_new && echo "$beta" || true)"
        echo "security<<EOF_SECURITY"
        for c in "${sec[@]}"; do echo "$c"; done
        echo "EOF_SECURITY"
    } >> "$GITHUB_OUTPUT"
fi
echo "${#new[@]} new upstream commits, ${#sec[@]} security relevant, replay ok: $replay_ok, release ready: $release_ready, beta from new line: $beta_new"
