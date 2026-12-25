#!/usr/bin/env bash
# NPMplus · Hotte – Startbefehl für den Installer:
#
#   bash -c "$(curl -fsSL https://raw.githubusercontent.com/Hotte512/NPMplus/claude/hotte-ci/install/get.sh)"
#
# install.sh ist größer, als ein einzelnes Befehlsargument sein darf, und lässt sich deshalb nicht direkt mit
# bash -c "$(curl …)" starten. Dieses kleine Skript lädt es herunter und führt es aus; Umgebungsvariablen
# (MODE, CHANNEL, …) und Argumente gelten wie bei install.sh.
set -euo pipefail
tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
curl -fsSL https://raw.githubusercontent.com/Hotte512/NPMplus/claude/hotte-ci/install/install.sh -o "$tmp"
bash "$tmp" "$@"
