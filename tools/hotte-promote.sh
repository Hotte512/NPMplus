#!/usr/bin/env bash
# Gibt ein veröffentlichtes Image als hotte-stable frei.
#
#   hotte-promote.sh                  automatisch: neueste Version, die mindestens STABLE_DAYS Tage alt ist
#   hotte-promote.sh now              sofort die neueste Version (z. B. für einen Sicherheits-Fix)
#   hotte-promote.sh 2026.12.24-2     genau diese Version, auch eine ältere (Rückkehr zu einer früheren Version)
#
# Ein offenes Issue mit „[hold stable]“ im Titel hält die automatische Freigabe an (manuelle Freigaben gehen weiter).
# Umgebung: GITHUB_REPOSITORY, IMAGE (z. B. ghcr.io/hotte512/npmplus), GH_TOKEN; DRY_RUN=1 zeigt nur, was passieren würde.
set -euo pipefail

want=${1:-}
days=${STABLE_DAYS:-3}
repo=${GITHUB_REPOSITORY:?}
image=${IMAGE:?}

run() {
    if [[ "${DRY_RUN:-0}" == 1 ]]; then echo "[dry-run] $*" >&2; else "$@"; fi
}

# Versionen (Datum-Nummer) mit Commit, sortiert
versions() {
    gh api --paginate "repos/$repo/git/matching-refs/tags/$1" --jq ".[] | \"\(.ref | ltrimstr(\"refs/tags/$1\")) \(.object.sha)\"" |
        sort -V -k1,1
}

published=$(versions hotte-v)
stable=$(versions hotte-stable-v | awk 'END { print $1 }')
[[ -n "$published" ]] || { echo "keine veröffentlichten Versionen"; exit 0; }

case "$want" in
    "")
        holds=$(gh api "repos/$repo/issues?state=open&per_page=100" --jq '[.[] | select(.pull_request == null) | select(.title | test("\\[hold stable\\]"; "i"))] | length')
        if [[ "$holds" != 0 ]]; then
            echo "automatische Freigabe angehalten (offenes Issue mit [hold stable])"
            exit 0
        fi
        cutoff=$(TZ=Europe/Berlin date -d "-$days days" +%Y.%m.%d)
        candidate=$(awk -v c="$cutoff" '{ split($1, p, "-"); if (p[1] <= c) v = $1 } END { print v }' <<< "$published")
        ;;
    now) candidate=$(awk 'END { print $1 }' <<< "$published") ;;
    *) candidate=$want ;;
esac

if [[ -z "$candidate" ]]; then
    echo "noch keine Version ist $days Tage alt"
    exit 0
fi
sha=$(awk -v v="$candidate" '$1 == v { print $2 }' <<< "$published")
[[ -n "$sha" ]] || { echo "Version $candidate gibt es nicht" >&2; exit 1; }
if [[ "$candidate" == "$stable" ]]; then
    echo "hotte-stable ist bereits $stable"
    exit 0
fi
newest=$(printf '%s\n%s\n' "$candidate" "$stable" | sort -V | tail -n1)
if [[ -z "$want" && -n "$stable" && "$newest" == "$stable" ]]; then
    echo "hotte-stable ($stable) ist neuer als $candidate, automatisch wird nicht zurückgestuft"
    exit 0
fi

echo "hotte-stable: ${stable:-–} -> $candidate"
run docker buildx imagetools create -t "$image:hotte-stable" "$image:hotte-v$candidate"
# neuere stable-Tags entfernen (Rückkehr zu einer älteren Version), damit der Footer die richtige Version vergleicht
while read -r v _; do
    [[ -n "$v" && "$v" != "$candidate" ]] || continue
    if [[ "$(printf '%s\n%s\n' "$v" "$candidate" | sort -V | tail -n1)" == "$v" ]]; then
        run gh api -X DELETE "repos/$repo/git/refs/tags/hotte-stable-v$v" > /dev/null
    fi
done <<< "$(versions hotte-stable-v)"
run gh api "repos/$repo/git/refs" -f ref="refs/tags/hotte-stable-v$candidate" -f sha="$sha" > /dev/null
if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then
    echo "hotte-stable: \`${stable:-–}\` → \`$candidate\`" >> "$GITHUB_STEP_SUMMARY"
fi
