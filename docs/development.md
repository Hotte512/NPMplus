# Entwicklung und Build

## Branches

| Branch | Inhalt |
| --- | --- |
| `claude/hotte-ci` | Standard-Branch: Build-Workflow, `hotte-sync.env`, Dokumentation, Changelog |
| `claude/hotte-features` | Upstream `develop` (Commit `FEATURES_BASE`) plus die eigenen Feature-Commits |

Auf `claude/hotte-ci` liegen außerdem der Installer (`install/install.sh`, `install/proxmox.sh`) und die
Referenz-Konfiguration `deploy/compose.yaml`. Der Installer erzeugt dieselbe Datei; Änderungen an einer Stelle
daher an der anderen nachziehen. Die Skripte vor jedem Push mit `shellcheck -x install/*.sh deploy/*.sh` prüfen.

Der CrowdSec-Helfer (`deploy/crowdsec-helper.sh`, POSIX-sh, läuft mit busybox im CrowdSec-Image) steckt unverändert
als Heredoc in `install.sh` (Funktion `crowdsec_helper_script`), damit der Installer eine einzelne Datei bleibt.
Nach jeder Änderung neu einbetten und prüfen, dass beide gleich sind:

```bash
bash -c 'NPMPLUS_HOTTE_LIB=1 . install/install.sh; crowdsec_helper_script' | diff - deploy/crowdsec-helper.sh
```

`body_config` im Helfer und `crowdsec_body_config` im Installer erzeugen dieselbe Datei; beide gleich halten, sonst
schreibt der Helfer die Datei beim ersten Lauf neu.

Der Helfer ist zum Testen ohne Container lauffähig: `HELPER_IN`, `HELPER_OUT`, `HELPER_CONF_DIR`,
`HELPER_STATE_DIR`, `HELPER_TMP` ersetzen die Pfade, `HELPER_ONCE=1` macht einen Durchlauf; `cscli`, `crowdsec` und
`pidof` lassen sich über `PATH` durch Attrappen ersetzen. Mit dash und mit busybox `sh` (im CrowdSec-Image) testen.
`install.sh` läuft auch unter Alpine (busybox): keine GNU-only-Optionen verwenden (`grep -P`, `sed -i` mit
GNU-Erweiterungen, `stat -c`, `date -d`, `timeout`, `hostname -I` nur als Rückfall) und keine Prozess-Substitution
`<( … )` (braucht `/dev/fd`).

Nur für Tests: `OS_RELEASE_FILE=<Datei>` ersetzt `/etc/os-release` (z. B. Alpine-Pfad mit `DRY_RUN=1` auf einem
Debian-Rechner prüfen), `NPMPLUS_HOTTE_LIB=1` lädt beim `source` nur die Funktionen, ohne den Ablauf zu starten.
`OLD_COMPOSE=<Datei> DRY_RUN=1` zeigt die Übernahme einer fremden compose.yaml (`docker compose config` braucht
keinen laufenden Docker-Dienst).

Jede Funktion ist ein eigener Commit auf `claude/hotte-features`. Neue Funktionen verändern Upstream-Dateien so
wenig wie möglich (neue Dateien bevorzugen, in Upstream-Dateien nur kurze Aufrufe), damit spätere Rebases
selten Konflikte haben.

## Build

Workflow `.github/workflows/hotte-sync.yml`, Konfiguration in `hotte-sync.env`:

- Läuft jede Nacht um 01:17 UTC, bei jedem Push auf `claude/hotte-ci` und manuell (Option `force`).
- **`BASE=pinned`** (Standard): baut `claude/hotte-features` genau so, wie er ist. Unveränderter Code wird
  übersprungen, außer sonntags (Auffrischen der Basis-Pakete).
- **`BASE=release`**: setzt die Feature-Commits auf das neueste Upstream-Release. Klappt das nicht, wird ein Issue
  angelegt und das letzte Image bleibt.
- Ergebnis: `ghcr.io/hotte512/npmplus:hotte-main` und `:hotte-<tree-hash>`. Die Version im Image lautet
  `<basis>-<commit>-hotte`.
- Geplante Workflows laufen nur auf dem Standard-Branch des Forks, deshalb muss `claude/hotte-ci` Standard bleiben.

## Upstream übernehmen

Upstream `develop` wird regelmäßig neu geschrieben (Force-Push). Deshalb wird nicht automatisch nachgezogen,
sondern bei Bedarf:

1. Feature-Commits auf das neue `upstream/develop` setzen (`git cherry-pick FEATURES_BASE..claude/hotte-features`),
   Konflikte lösen.
2. Lint (Biome), Schema-Prüfung (`node backend/validate-schema.js`), Frontend-Build, betroffene Funktionen testen.
   Dafür die Node- und pnpm-Version von Upstream verwenden (Node aus dem `Dockerfile`, pnpm aus
   `packageManagerDependencies` im `pnpm-lock.yaml`, derzeit Node 26 und pnpm 12); ältere Versionen lesen das
   Lockfile nicht bzw. scheitern an neuer Syntax. Startfehler zeigt schon das Laden von `backend/app.js` mit
   anschließendem `migrateUp()` (braucht ein beschreibbares `/data/npmplus`).
3. `claude/hotte-features` per Force-Push (mit Lease) ersetzen.
4. `FEATURES_BASE` in `hotte-sync.env` auf den neuen Upstream-Commit setzen und pushen, das startet den Build.
5. Eintrag im [CHANGELOG](../CHANGELOG.md) unter „Upstream“.

## Warum nicht auf dem Upstream-Release?

Die Upstream-Releases (zuletzt `2026-11-18-r1`) entstehen noch aus der alten Linie: `2026-07-15-r1` plus einzelne
nginx-Updates. `develop` ist seitdem mehrere hundert Commits weiter (neue Fassung mit geänderten Tabellen und
Spaltennamen), die Features passen nur darauf. Vor einem Wechsel auf `BASE=release` prüfen, ob das neueste Release
`FEATURES_BASE` enthält:

```bash
git merge-base --is-ancestor <FEATURES_BASE> <release-tag> && echo passt
```

## Regeln für dieses öffentliche Repository

Nichts aus dem eigenen Netz gehört in Code, Doku, Commits, Issues oder Kommentare:

- keine echten Domains, Hostnamen, internen IP-Adressen, MAC-Adressen
- keine API-Keys, Tokens, Passwörter, Site-IDs, Konto- oder Geräte-IDs
- keine E-Mail-Adressen, Namen oder Pfade aus dem eigenen System
- in Beispielen nur `example.com` / `example.org` und `192.168.1.x` (bzw. RFC-5737-Adressen)

Doku und Changelog werden mit jeder Änderung gepflegt.
