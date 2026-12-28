🇩🇪 Deutsch · [🇬🇧 English](README.en.md)

# NPMplus · Hotte

Eigene Variante von [NPMplus](https://github.com/ZoeyVid/NPMplus) (Reverse-Proxy mit Weboberfläche, Fork des
Nginx Proxy Manager) mit zusätzlichen Funktionen für Homelab und UniFi-Netze. Fertiges Docker-Image:
`ghcr.io/hotte512/npmplus:hotte-stable` (freigegeben nach 3 Tagen; neuester Build: `:hotte-main`).

> **English:** A community build of NPMplus with extra features: tags and notes for proxy hosts, a log viewer,
> local DNS records on UniFi gateways (optionally through the permission proxy
> [UniFi API Guard](https://github.com/Hotte512/unifi-api-guard)), Pi-hole or AdGuard Home, access lists with a
> preview, DynDNS names and per-list country exceptions, ACME pass-through and an http.net DNS provider.
> One-line installer for Proxmox LXC with optional CrowdSec and UniFi API Guard, see
> [docs/installation.md](docs/installation.md). Docs are in German; issues in English are welcome.

- **Installation:** [docs/installation.md](docs/installation.md)
- **Funktionen und Bedienung:** [docs/features.md](docs/features.md)
- **Änderungen:** [CHANGELOG.md](CHANGELOG.md)
- **Build, Branches, Upstream-Updates:** [docs/development.md](docs/development.md)

## Überblick der Erweiterungen

| Bereich | Funktion |
| --- | --- |
| Proxy-Hosts | Notizen, Tags, Gruppierung, kompakte Tabelle mit ein-/ausblendbaren Spalten |
| Proxy-Hosts | Breiter Dialog mit zwei Spalten, ⓘ-Erklärungen zu den Optionen (auch TLS) |
| Proxy-Hosts | ACME-http-01-Challenges an das Ziel weiterleiten (eigener Port) |
| Proxy-Hosts | Lokaler DNS-Eintrag auf einem UniFi-Gateway (UniFi Network 9.4+, optional über den [UniFi API Guard](https://github.com/Hotte512/unifi-api-guard)), einem Pi-hole (ab v6) oder AdGuard Home |
| Zugriffslisten | Anzeige der Proxy-Hosts, die eine Liste verwenden; Details per ⓘ; Liste abschalten oder pro Host aussetzen |
| Zugriffslisten | Vorschau „Wer kommt rein?“ mit Testbesucher und Tabelle typischer Kombinationen |
| Zugriffslisten | Hostnamen (z. B. DynDNS) als Regel, alle 5 Minuten neu aufgelöst, mit Anzeige der aktuellen Adresse |
| Zugriffslisten | IP-Regeln einer Liste auf Wunsch auch aus gesperrten Ländern erlauben |
| Zertifikate | DNS-Challenge über http.net, beschränkt auf erlaubte Zonen |
| Logs | Log-Viewer für nginx-, Certbot- und NPMplus-Logs, API-Keys werden im Log maskiert |
| Oberfläche | Hotte-Logo, Hotte-Version und Kanal im Footer mit Update-Hinweis, zweites Menüband für Unterseiten |
| Installation | Installer für Proxmox-LXC und vorhandene Debian/Ubuntu-Systeme, optional mit CrowdSec und UniFi API Guard; Befehl `npmplus-hotte` für Updates, Kanal, Versionen, Sicherung und Zurückrollen |
| Updates | Anonyme Nutzungszählung (abschaltbar, siehe unten) |
| Updates | Kanäle `stable` (nach 3 Tagen freigegeben) und `main`, nächtliches Update, Upstream-Bericht mit Sicherheits-Hinweisen |

Alle Funktionen von NPMplus selbst (CrowdSec, gehärtetes TLS, HTTP/3, …) bleiben erhalten.

## Installation

**Proxmox VE** – auf dem Host ausführen, legt einen Debian-LXC an und installiert alles darin:

```bash
bash -c "$(curl -fsSL https://raw.githubusercontent.com/Hotte512/NPMplus/claude/hotte-ci/install/proxmox.sh)"
```

**Vorhandener LXC oder VM** (Debian 12/13, Ubuntu 22.04/24.04) – als root ausführen:

```bash
bash -c "$(curl -fsSL https://raw.githubusercontent.com/Hotte512/NPMplus/claude/hotte-ci/install/get.sh)"
```

Der Installer fragt, ob der **UniFi API Guard** und **CrowdSec** mit eingerichtet werden sollen, installiert bei
Bedarf Docker und schreibt eine `compose.yaml`. Details, unbeaufsichtigte Installation und Deinstallation:
[docs/installation.md](docs/installation.md).

**Von Hand:** [deploy/compose.yaml](deploy/compose.yaml) ist die Referenz-Konfiguration mit auskommentierten Blöcken
für Guard und CrowdSec. Ein bestehendes NPMplus lässt sich umstellen, indem nur das Image getauscht wird:

```yaml
services:
  npmplus:
    image: ghcr.io/hotte512/npmplus:hotte-stable
    pull_policy: always
```

## UniFi API Guard (optional, empfohlen mit lokalem DNS über UniFi)

UniFi-API-Keys haben keine Berechtigungsstufen: Wer den Key aus NPMplus erbeutet, könnte die ganze Firewall
umkonfigurieren. Der [UniFi API Guard](https://github.com/Hotte512/unifi-api-guard) ist ein kleiner Rechte-Proxy
davor. NPMplus bekommt einen eigenen Key, der nur DNS-Einträge der eigenen Domains anlegen, ändern und löschen darf.
Läuft der Guard auf demselben Host, ist er nur lokal erreichbar (`http://127.0.0.1:8090`). Einrichtung:
[Anleitung des Guards](https://github.com/Hotte512/unifi-api-guard/blob/main/docs/anleitung.md).
Den Key legt man im Guard mit der Vorlage „Lokale DNS-Einträge“ an, die Regeln setzt sie automatisch. Ab Guard v1.1.0
lassen sich Regeln später im Formular auf der Key-Seite ändern, ohne JSON. Die Version zeigt die Fußzeile des Guards.
Empfohlen ist **Guard v1.2.0 oder neuer**: Die Version enthält Sicherheitsfixes, und erst ab ihr erkennt NPMplus den Guard und
verlinkt seine Verwaltung. Mit dem Image-Tag `latest` (Vorgabe des Installers) holt `install.sh --update` sie automatisch.

## Build-Stand

Das Image wird derzeit aus dem Upstream-Branch **`develop`** gebaut (plus die eigenen Funktionen), weil das
aktuelle Upstream-Release noch von der alten Code-Linie stammt. Sobald ein Release auf der neuen Linie erscheint,
wird auf **Release-Basis** umgestellt. Hintergrund: [docs/development.md](docs/development.md).

## Updates

Der Installer kann ein tägliches Update einrichten. Von Hand, mit Auswahl von Kanal oder Version:

```bash
npmplus-hotte
```

**Sicherung und Zurückrollen:** Vor jedem Update sichert `npmplus-hotte` die Daten von NPMplus und die
`compose.yaml` (das tägliche Update nur, wenn es ein neues Image gibt; die letzten 5 bleiben). Klappt etwas nicht,
geht es mit `npmplus-hotte rollback` zurück auf Daten und Version von vorher. Details:
[docs/installation.md](docs/installation.md#sicherung-und-zurückrollen).

## Anonyme Nutzungszählung

Damit grob sichtbar wird, wie viele Installationen es gibt, lädt NPMplus Hotte **einmal am Tag eine 1 Byte große
Datei** aus dem GitHub-Release [`usage-ping`](https://github.com/Hotte512/NPMplus/releases/tag/usage-ping)
(`ping-stable` oder `ping-main`, je nach Kanal). GitHub zählt die Downloads; diese Zahl ist das einzige Ergebnis.

- **Gesendet wird nichts:** keine ID, kein Hostname, keine Domains, keine Konfiguration. Die Anfrage enthält nur den
  User-Agent `NPMplus-Hotte/<Version>`.
- **Was GitHub sieht:** wie bei jedem Download die IP-Adresse und die Uhrzeit. Das Projekt bekommt keine IP-Adressen,
  nur die Download-Zahl pro Datei, und die ist über die GitHub-API öffentlich.
- **Standard: an.** Abschalten unter **Einstellungen › Hotte › „Diese Installation zählen (anonym)“** oder dauerhaft
  mit `HOTTE_USAGE_PING=false` bei `npmplus` unter `environment` in der `compose.yaml`. Der Installer weist am Ende
  darauf hin.
- Es ist nur eine Schätzung: Installationen ohne Internet oder mit abgeschalteter Zählung fehlen, ein Neustart kann
  eine Installation an einem Tag doppelt zählen.

## Haftungsausschluss und Hinweise

- **Keine Haftung, keine Gewähr.** Privates Hobby-Projekt. Nutzung auf eigenes Risiko; vor Änderungen am
  Live-System eine Sicherung bzw. einen Proxmox-Snapshot anlegen. Für Schäden, Datenverlust oder Ausfälle wird
  keine Haftung übernommen.
- **Mit KI-Unterstützung entwickelt.** Code, Skripte und Doku entstehen mit Hilfe von KI (Claude), werden
  geprüft und getestet, können aber trotzdem Fehler enthalten. Skripte vor dem Ausführen lesen.
- **Nicht mit dem NPMplus-Upstream verbunden** – Fehler dieser Variante bitte hier melden, nicht bei NPMplus.
- Lizenz wie NPMplus (AGPL-3.0, Teile MIT).

> **English:** No warranty, no liability – use at your own risk and keep a backup/snapshot. Developed with AI
> assistance (Claude); reviewed and tested, but mistakes are possible. Not affiliated with NPMplus upstream.
