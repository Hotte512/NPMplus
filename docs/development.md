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

Workflow `.github/workflows/hotte-sync.yml`, Konfiguration in `hotte-sync.env`, Hilfsskripte in `tools/`:

- Läuft jede Nacht um 01:17 UTC, bei jedem Push auf `claude/hotte-ci` und manuell (Optionen `force`, `promote`).
- **`BASE=pinned`** (Standard): baut `claude/hotte-features` genau so, wie er ist. Unveränderter Code wird
  übersprungen, außer sonntags (Auffrischen der Basis-Pakete) und wenn das veröffentlichte Image Alpine-Paket-Updates
  hat (nächtliche Prüfung mit `apk list -u`), damit Sicherheits-Fixes der Pakete innerhalb eines Tages ankommen.
- **`BASE=release`**: setzt die Feature-Commits mit `tools/hotte-replay.sh` auf das neueste Upstream-Release. Klappt
  das nicht, wird ein Issue angelegt und das letzte Image bleibt.
- **Starttest:** Erst startet das zuletzt veröffentlichte `hotte-main` mit leerem `/data`, danach das neue Image auf
  denselben Daten (Update-Test, `tools/smoke-test.sh` mit `SMOKE_PREV_IMAGE`). Das neue muss „healthy“ werden, `/api`
  beantworten und die eigenen Routen laden (`/api/crowdsec/status` usw. antworten ohne Anmeldung mit 401). Erst dann
  wird es veröffentlicht, sonst bleibt das letzte Image und ein Issue wird angelegt. Lokal:
  `tools/smoke-test.sh <image>` (Docker nötig; hinter einem TLS-Proxy dessen CA per `SMOKE_DOCKER_ARGS` mitgeben).
- **Startsperren:** NPMplus hält beim Start an (`sleep inf`), wenn es Daten an einem veralteten Ort findet, z. B.
  GeoIP-Datenbanken unter `/data/goaccess/geoip`. `tools/start-blockers.sh` sucht vor dem Starttest solche Sperren
  (Bedingung erwähnt `/data`). Eine neue stoppt den Build mit Issue: erst `install.sh --update` die Daten umziehen
  lassen, dann die Zeile in `tools/start-blockers.known` eintragen.
- Ergebnis: `ghcr.io/hotte512/npmplus:hotte-main`, `:hotte-<tree-hash>` und `:hotte-v<version>`.
- **Freigabe `hotte-stable`** (Job `promote-stable`, nachts nach dem Build und manuell, `tools/hotte-promote.sh`):
  Die neueste Version, die mindestens 3 Tage alt ist, wird per `docker buildx imagetools create` (ohne Neubau, gleicher
  Digest) zu `hotte-stable`, dazu der Git-Tag `hotte-stable-v<version>` für den Update-Hinweis im Footer.
  Automatisch wird nie zurückgestuft. Manuell (Actions › Hotte Sync Build › Run workflow, Feld `promote`):
  `now` gibt sofort die neueste Version frei (Sicherheits-Fix), eine Version wie `2026.12.24-2` gibt genau diese frei,
  auch eine ältere (Rückkehr; neuere `hotte-stable-v*`-Tags werden dabei entfernt). Ein offenes Issue mit
  `[hold stable]` im Titel hält die automatische Freigabe an, z. B. wenn auf `main` ein Fehler aufgefallen ist.
  Lokal prüfen: `DRY_RUN=1 IMAGE=ghcr.io/hotte512/npmplus GITHUB_REPOSITORY=Hotte512/NPMplus tools/hotte-promote.sh`.
- Hotte-Version: `JJJJ.MM.TT-N`, Build-Datum (Berlin) und laufende Nummer am Tag. Der Build schreibt sie samt
  Upstream-Stand als `hotte` in beide `package.json` und setzt nach dem Veröffentlichen den Git-Tag `hotte-v<version>`
  auf den gebauten Feature-Commit. Die Update-Prüfung im Footer vergleicht je nach `HOTTE_CHANNEL` (setzt der Installer) mit dem neuesten
  `hotte-stable-v*` (stable), `hotte-v*` (main) oder gar nicht (feste Version). Das Feld
  `version` bleibt `<basis>-<commit>-hotte`.
- Geplante Workflows laufen nur auf dem Standard-Branch des Forks, deshalb muss `claude/hotte-ci` Standard bleiben.

### Upstream-Bericht

Der Job `upstream-report` (nachts und manuell) pflegt das Issue „Hotte: Upstream-Bericht“ (`tools/hotte-probe.sh`):

- neue Upstream-Commits, die in `claude/hotte-features` fehlen (inhaltsgleiche zählen als vorhanden), getrennt nach
  **sicherheitsrelevant** (Stichworte wie auth, token, oidc, xss, inject, tls), Versions-Updates und Übrigem;
- ob sich die Feature-Commits ohne Konflikt auf das aktuelle `develop` setzen lassen, sonst den ersten Konflikt;
- ob das neueste Release (Tag `JJJJ-MM-TT-rN`) die Basis enthält, also `BASE=release` möglich ist;
- ob nach dem neuesten Release eine Beta (Tag `JJJJ-MM-TT-bN`) aus der neuen Linie erschienen ist, d. h. ihr fehlt
  weniger als die Hälfte der Basis-Commits, die dem Release fehlen. Bisher folgte das Release etwa eine Woche später.

Kommen neue sicherheitsrelevante Commits, eine solche Beta oder ein passendes Release dazu, schreibt der Job einen
Kommentar (Benachrichtigung). Ist alles übernommen und gibt es nichts zu melden, schließt er das Issue. Die Stichwortsuche ist bewusst breit: Treffer prüfen, nicht blind übernehmen.

## Upstream übernehmen

Upstream `develop` wird regelmäßig neu geschrieben (Force-Push). Deshalb wird nicht automatisch nachgezogen,
sondern bei Bedarf, angestoßen durch den Upstream-Bericht:

1. Feature-Commits auf das neue `upstream/develop` setzen:
   `tools/hotte-replay.sh <FEATURES_BASE> origin/claude/hotte-features upstream/develop` (im Feature-Checkout, mit
   Remote `upstream`). Das Skript führt die Übersetzungsdateien schlüsselweise zusammen
   (`tools/merge-translations.py`) und überspringt schon enthaltene Commits. Bei einem Konflikt bleibt es stehen:
   lösen, `git cherry-pick --continue`, dann mit dem gelösten Commit als Basis erneut aufrufen.
2. Lint (Biome), Schema-Prüfung (`node backend/validate-schema.js`), Frontend-Build, betroffene Funktionen testen.
   Dafür die Node- und pnpm-Version von Upstream verwenden (Node aus dem `Dockerfile`, pnpm aus
   `packageManagerDependencies` im `pnpm-lock.yaml`, derzeit Node 26 und pnpm 12); ältere Versionen lesen das
   Lockfile nicht bzw. scheitern an neuer Syntax. Startfehler zeigt schon das Laden von `backend/app.js` mit
   anschließendem `migrateUp()` (braucht ein beschreibbares `/data/npmplus`).
3. `claude/hotte-features` per Force-Push (mit Lease) ersetzen.
4. `FEATURES_BASE` in `hotte-sync.env` auf den neuen Upstream-Commit setzen und pushen, das startet den Build.
5. Eintrag im [CHANGELOG](../CHANGELOG.md) unter „Upstream“.

### Sicherheits-Fixes vorziehen

Passt ein großer Upstream-Umbau noch nicht, sicherheitsrelevante Commits einzeln übernehmen:
`git cherry-pick -x <commit>` oben auf `claude/hotte-features`, prüfen wie in Schritt 2, normal pushen (kein
Force-Push nötig). `FEATURES_BASE` bleibt. Beim nächsten vollständigen Übernehmen erkennt `hotte-replay.sh` die
Commits als schon enthalten und überspringt sie. Bringt ein solcher Commit eine Migration mit, läuft sie früher als
die älteren Upstream-Migrationen; knex führt die fehlenden später trotzdem aus.

## Release-Channel

Die Upstream-Releases (zuletzt `2026-12-09-r2`) entstehen noch aus der alten Linie: `2026-07-15-r1` plus einzelne
nginx-Updates. `develop` ist seitdem mehrere hundert Commits weiter (neue Fassung mit geänderten Tabellen und
Spaltennamen), die Features passen nur darauf. Sobald Upstream Betas oder Releases aus dem neuen `develop` erstellt, meldet das
der Upstream-Bericht. Dann:

1. Features mit `tools/hotte-replay.sh` auf das Release setzen und wie oben prüfen.
2. `claude/hotte-features` und `FEATURES_BASE` auf das Release setzen, `BASE=release` in `hotte-sync.env`.

Danach setzt der Build die Features bei jedem neuen Release selbst um und meldet Konflikte per Issue. Upstream-Fixes
kommen dann gebündelt mit den Releases; dringende Sicherheits-Fixes aus `develop` weiterhin wie oben vorziehen.

## Nutzungszählung auswerten

Der Workflow `.github/workflows/usage-stats.yml` (täglich 04:23 UTC, auch von Hand startbar) legt das Release
`usage-ping` mit `ping-stable` und `ping-main` an, falls es fehlt, und schreibt die Download-Zahlen in `usage.csv` auf
dem Branch `usage-stats`. `tools/usage.sh [Tage]` zeigt daraus die Pings pro Tag und Kanal (≈ aktive
Installationen). Die Zählung im Backend steht in `backend/internal/hotte-usage-ping.js` (Branch
`claude/hotte-features`). Änderungen daran nur in Absprache und mit Hinweis in README und Changelog.

## Regeln für dieses öffentliche Repository

Nichts aus dem eigenen Netz gehört in Code, Doku, Commits, Issues oder Kommentare:

- keine echten Domains, Hostnamen, internen IP-Adressen, MAC-Adressen
- keine API-Keys, Tokens, Passwörter, Site-IDs, Konto- oder Geräte-IDs
- keine E-Mail-Adressen, Namen oder Pfade aus dem eigenen System
- in Beispielen nur `example.com` / `example.org` und `192.168.1.x` (bzw. RFC-5737-Adressen)

Doku und Changelog werden mit jeder Änderung gepflegt.

## Ideen für später

- **ASN in Zugriffslisten:** Netze eines Providers oder Cloud-Anbieters per ASN freigeben oder sperren (MaxMind
  GeoLite2-ASN über `geoipupdate`). Vorher prüfen, ob das nginx-GeoIP-Modul die ASN-Datenbank lesen kann.
- **FRITZ!Box als DNS-Server für lokale Einträge:** FRITZ!OS kann bisher keine eigenen DNS-Einträge (z. B.
  `app.example.com` → LAN-IP) anlegen, weder in der Oberfläche noch per TR-064. Bei jedem neuen FRITZ!OS prüfen;
  einbauen als weiterer Anbieter in `backend/lib/hotte-dns-providers.js`.
