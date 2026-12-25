#!/bin/bash
# Rough usage count of NPMplus Hotte: downloads of ping-stable and ping-main from the release "usage-ping".
# Every installation with the anonymous usage count switched on downloads one of them about once a day
# (at most every 20 hours). Needs bash and the GitHub CLI (gh, logged in with "gh auth login").
#
# Usage: tools/usage.sh [days]
#   Pings per day (= roughly active installations) per channel, from usage.csv on the branch "usage-stats"
#   (written once a day by .github/workflows/usage-stats.yml), plus a row "now".
# Limits: an estimate only. Installations that are offline or have the count switched off are missing,
# a restart can count an installation twice on one day, GitHub updates the counters with a delay.
set -euo pipefail
repo="${GITHUB_REPOSITORY:-Hotte512/NPMplus}"
days="${1:-14}"
[[ "$days" =~ ^[0-9]+$ ]] || { echo "days must be a number" >&2; exit 1; }

csv="$(gh api -H 'Accept: application/vnd.github.raw' "repos/$repo/contents/usage.csv?ref=usage-stats" 2> /dev/null)" || csv="date,ping_stable,ping_main"
now="$(gh api "repos/$repo/releases/tags/usage-ping" \
    --jq '"now," + ([(.assets[] | select(.name == "ping-stable") | .download_count) // 0, (.assets[] | select(.name == "ping-main") | .download_count) // 0] | map(tostring) | join(","))')"
printf '%s\n%s\n' "$csv" "$now" | awk -F, -v days="$days" '
    NR == 1 || NF < 3 { next }
    { order[++n] = $1; s[n] = $2; m[n] = $3 }
    END {
        printf "%-12s %8s %8s %8s %8s\n", "DATE (UTC)", "STABLE", "+/DAY", "MAIN", "+/DAY"
        start = (n > days + 1) ? n - days : 1
        for (i = start; i <= n; i++) {
            ds = (i > 1) ? s[i] - s[i-1] : "-"
            dm = (i > 1) ? m[i] - m[i-1] : "-"
            printf "%-12s %8d %8s %8d %8s\n", order[i], s[i], ds, m[i], dm
        }
        print "Rows are taken at about 04:23 UTC; \"now\" counts from the last row until now."
    }'
