#!/usr/bin/env bash
# hotte-replay.sh BASIS FEATURES ZIEL – setzt die Feature-Commits (BASIS..FEATURES) im aktuellen Repository auf ZIEL.
#
# Läuft auf einem abgetrennten HEAD (detached), Branches bleiben unverändert. Übersetzungsdateien führt
# tools/merge-translations.py schlüsselweise zusammen. Commits, die ZIEL schon enthält, werden übersprungen.
# Ergebnis: Exit 0 und HEAD = umgesetzter Stand; Exit 1 bei einem Konflikt: der Cherry-Pick bleibt stehen
# (lösen und „git cherry-pick --continue“, danach das Skript mit BASIS=<gelöster Commit> erneut), mit
# REPLAY_ABORT=1 wird er abgebrochen. Konfliktdateien stehen dann in $REPLAY_REPORT (falls gesetzt).
set -euo pipefail
base=$1 features=$2 onto=$3
here=$(cd "$(dirname "$0")" && pwd)

git config merge.hotte-translations.name "NPMplus translations, merged per key"
git config merge.hotte-translations.driver "python3 '$here/merge-translations.py' %O %A %B"
attr="$(git rev-parse --git-path info)/attributes"
mkdir -p "$(dirname "$attr")"
grep -qs 'hotte-translations' "$attr" || echo 'frontend/translations/ui/*.json merge=hotte-translations' >> "$attr"

mapfile -t commits < <(git rev-list --reverse --no-merges "$base..$features")
echo "replaying ${#commits[@]} commits onto $(git rev-parse --short "$onto")"
git checkout -q --detach "$onto"
for c in "${commits[@]}"; do
    if git -c core.editor=true cherry-pick --allow-empty "$c" > /dev/null 2>&1; then
        # schon in ZIEL enthalten: leerer Commit, wieder entfernen
        if git diff --quiet HEAD~1 HEAD; then git reset -q --hard HEAD~1; fi
        continue
    fi
    mapfile -t conflicts < <(git diff --name-only --diff-filter=U)
    if ((${#conflicts[@]} == 0)) && git diff --cached --quiet; then
        git cherry-pick --skip
        continue
    fi
    echo "conflict: $(git log -1 --format='%h %s' "$c")"
    printf '  %s\n' "${conflicts[@]}"
    if [[ -n "${REPLAY_REPORT:-}" ]]; then
        { git log -1 --format='%h %s' "$c"; printf '%s\n' "${conflicts[@]}"; } > "$REPLAY_REPORT"
    fi
    if [[ "${REPLAY_ABORT:-0}" == 1 ]]; then git cherry-pick --abort; fi
    exit 1
done
echo "all commits applied"
