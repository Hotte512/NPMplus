# Changelog

Alle Änderungen an NPMplus · Hotte. Format angelehnt an [Keep a Changelog](https://keepachangelog.com/de/1.1.0/),
Einträge nach Datum. Upstream-Änderungen stehen im [NPMplus-Repository](https://github.com/ZoeyVid/NPMplus).

## 2026-12-28

### Neu
- **Sicherung und Zurückrollen:** Vor jedem Update sichert `npmplus-hotte` die Daten von NPMplus und die
  `compose.yaml`, das tägliche Update nur bei einem neuen Image. Mit `npmplus-hotte rollback` geht es zurück auf Daten
  und Version von vorher. Die letzten 5 Sicherungen bleiben. Kommt auf bestehende Installationen mit dem nächsten
  `npmplus-hotte update`.

## 2026-12-25

### Neu
- **Footer:** Installationen ohne festgelegten Kanal (installiert vor den Kanälen) zeigen „Empfohlen: auf stable
  wechseln“; wechseln mit `npmplus-hotte update stable`.
- **Anonyme Nutzungszählung:** Einmal am Tag lädt NPMplus eine 1-Byte-Datei von GitHub, damit die Zahl der
  Installationen grob sichtbar wird. Es werden keine Daten gesendet. Standard an, abschalten unter Einstellungen ›
  Hotte oder mit `HOTTE_USAGE_PING=false`. Der Installer weist darauf hin, Details in der README.
- **IP-Regeln auch aus gesperrten Ländern:** Neuer Schalter im Reiter „Regeln“ einer Zugriffsliste. Adressen aus ihren
  „allow“-Regeln kommen dann auch durch, wenn ihr Land gesperrt ist, z. B. ein Dienst im Ausland mit festen Adressen.
  Neue Listen haben ihn eingeschaltet, bestehende Listen bleiben unverändert (aus). Die Vorschau berücksichtigt ihn.
- **Vorschau:** Neben jeder erlaubten Adresse steht der Name der Zugriffsliste, aus der sie kommt.
- **Domainnamen in Zugriffslisten:** Regeln können statt einer IP einen Domainnamen enthalten, z. B. eine
  DynDNS-Adresse. Er wird alle 5 Minuten neu aufgelöst, die Hosts werden bei einer Änderung automatisch angepasst.
  Im Reiter „Regeln“ stehen die aktuelle Adresse und die letzte Prüfung, dazu ein Hinweis, dass Hostnamen gehen.
- **Lokales DNS auch mit Pi-hole und AdGuard Home:** Die lokalen DNS-Einträge der Proxy-Hosts können statt auf einem
  UniFi-Gateway auch auf einem Pi-hole (ab v6) oder AdGuard Home angelegt werden (Einstellungen › Lokales DNS ›
  DNS-Server). Bestehende UniFi-Einstellungen bleiben unverändert.
- **Warnung bei Satisfy Any:** Wer Satisfy Any in einer Zugriffsliste umschaltet, sieht vor dem Speichern, welche Hosts
  die Liste nutzen und damit mit betroffen sind.
- **Freigabekanal `hotte-stable`:** Neue Builds werden erst nach 3 Tagen als `hotte-stable` freigegeben, das
  nächtliche Update holt standardmäßig nur diese. Mit `CHANNEL=main` gibt es jeden Build sofort, mit
  `CHANNEL=<Version>` bleibt der Host fest auf einer Version (auch zum Zurückgehen). Sicherheits-Builds lassen sich
  sofort freigeben, ein Issue mit `[hold stable]` hält die Freigabe an. Der Footer zeigt den Kanal.
- Installer: `GUARD_ADMIN_ALLOW_DOCKER=yes` macht die Guard-Admin-Oberfläche wieder aus Docker-Netzen erreichbar
  (`no` schaltet es ab, wirkt auch auf vorhandene Installationen).
- **Vorschau „Wer kommt rein?“** im Proxy-Host-Dialog: zeigt für Heimnetz und Zugriffe von außen, was die zugewiesenen
  Zugriffslisten zusammen bewirken (frei, Passwort, gesperrt), und warnt bei typischen Fehlern. Jede erlaubte Adresse
  aus den Regeln bekommt eine eigene Zeile (doppelte zusammengefasst), und ein Testfeld prüft eine beliebige IP mit Land.
  Ein Hinweis erklärt, wenn eine Länder-Whitelist Besucher nicht hereinlässt, weil IP-Regeln sie sperren. Aufklappbar
  darunter: „So geht's“ mit typischen Kombinationen und der richtigen Reihenfolge der Listen.
- **Befehl `npmplus-hotte` auf dem Host:** zeigt installierte Version, Kanal und verfügbare Versionen und
  aktualisiert auf Wunsch (`npmplus-hotte`, `npmplus-hotte update main`). Das automatische Update bleibt.
- **Zweites Menüband:** Auf den Seiten Proxy Hosts, Upstreams und Zugriffslisten (und anderen Gruppen mit
  Unterseiten) zeigt ein Band unter dem Hauptmenü alle Seiten der Gruppe. Das Dropdown bleibt wie bisher.

### Geändert
- **Doku:** README (deutsch und englisch) mit allen neuen Funktionen, Inhaltsverzeichnis in der Funktionsübersicht,
  Anleitung für ein eigenes Zertifikat der Verwaltungsoberfläche (Port 81) in der Installationsanleitung.
- Doku: Anleitung, wie Länder, Passwort und IP-Regeln in Zugriffslisten zusammenwirken, mit Beispiel „intern ohne
  Passwort, extern mit Passwort, nur bestimmte Länder“, als eine Liste und als Baukasten aus mehreren Listen.
- Vorhandene Installationen wechseln beim nächsten `install.sh --update` auf den Kanal `stable`.
- Proxy-Host-Dialog: Auf breiten Bildschirmen (ab 1200 px) stehen die Optionen in zwei Spalten, auf kleineren wie
  bisher untereinander.
- Der Starttest im Build prüft auch ein Update von der vorigen Version auf denselben Daten und stoppt bei neuen
  Startsperren von Upstream, bevor ein Image veröffentlicht wird.

### Behoben
- `npmplus-hotte update`: Meldung „tmp: unbound variable“ am Ende eines erfolgreichen Updates.
- **ⓘ-Hinweise in Dialogen zeigten nichts:** Seit dem Upstream-Umbau der Dialoge erschienen sie unsichtbar hinter
  dem Dialog.
- **Installer-Aufruf scheiterte mit „Argument list too long“:** Das Skript ist größer als ein einzelnes
  Befehlsargument sein darf. Der Einzeiler startet jetzt über das kleine `install/get.sh`:
  `bash -c "$(curl -fsSL …/install/get.sh)"` (Umgebungsvariablen wie `CHANNEL`, `MODE` wie bisher).
- **Hosts mit ACME-Weiterleitung offline** („invalid zone size“ beim nginx-Test): Seit dem Upstream-Update vom
  24.12. fehlte der Weiterleitung eine Angabe, nginx lehnte die Konfiguration des Hosts ab.
- **NPMplus startete nach dem Update nicht** (Oberfläche nicht erreichbar, im Browser „Failed to fetch dynamically
  imported module“), wenn GeoIP-Datenbanken noch unter `/opt/npmplus/goaccess/geoip` lagen. Upstream erwartet sie
  jetzt unter `/opt/npmplus/geoip`. `install.sh --update` verschiebt sie und passt den Pfad von `geoipupdate` an.

## 2026-12-24

### Neu
- **Zugriffslisten abschalten:** Eine Liste lässt sich vorübergehend abschalten (Schalter „Aktiv“ oder Menü der
  Tabelle). Sie bleibt allen Hosts zugewiesen, wird aber nirgends angewendet. Im Proxy-Host-Dialog lässt sich eine
  Liste außerdem nur für diesen Host aussetzen.
- **Details zu Zugriffslisten im Proxy-Host-Dialog:** ⓘ zeigt Regeln, Benutzer, Länder, Optionen und Notizen, der
  Stift öffnet die Liste.
- **Erklärungen im TLS-Reiter:** ⓘ an Zertifikat, HTTPS erzwingen, HTTP/3, HSTS, mTLS-Optionen, Schlüssel
  wiederverwenden und DNS-Challenge.

### Geändert
- **Beschreibung → Notizen:** Die Hotte-Beschreibung von Proxy-Hosts und Zugriffslisten ist in Upstreams neues
  Notizfeld umgezogen (automatisch beim Update). In den Tabellen steht die erste Zeile der Notizen.
- „Verzeichnis“ heißt wie bei Upstream jetzt „Gruppe“; die Gruppierung der Proxy-Hosts folgt dem.
- Der Proxy-Host-Dialog ist extra breit.
- Installer: `compose.yaml`, ihre Sicherungen und das Update-Log sind nur noch für root lesbar. Die Admin-Oberfläche
  des UniFi API Guard ist bei Neuinstallationen nicht mehr aus Docker-Netzen (172.16.0.0/12) erreichbar.

### Behoben
- **ACME-Weiterleitung (Sicherheit):** Nur noch echte Challenge-Anfragen gehen an das Ziel. Über Pfade wie
  `/.well-known/acme-challenge/..;/admin` ließen sich bei manchen Zielen Zugriffslisten und Auth Request umgehen.
  Ein- und Ausschalten braucht jetzt das Recht, Zertifikate zu verwalten.
- **UniFi DNS (Sicherheit):** Der API-Key wird nur noch über https mit geprüftem Zertifikat oder festgelegtem Fingerprint gesendet
  (unverschlüsselt nur an `127.0.0.1`, z. B. den UniFi API Guard). Nach einer Änderung der Gateway-URL muss der Key
  neu eingegeben werden. Fehler und Gateway-Details sehen nur Admins.
- **CrowdSec (Sicherheit):** Nach einer Änderung der Local-API- oder AppSec-URL muss der Bouncer-Key neu eingegeben werden.

### Upstream
- **Komplett auf Upstream-`develop` vom 24.12. nachgezogen**, unter anderem: Notizfeld für Hosts und Zugriffslisten,
  Geoblocking in Zugriffslisten, Load-Balancing (Seite „Upstreams“), Warnung vor dem Abschalten des eigenen Hosts,
  mehr Details in der Proxy-Host-Tabelle, neue Bausteine für Dialoge, Hinweise und Popover.

## 2026-12-23

### Upstream
- **Sicherheits-Fixes aus Upstream-`develop` vom 19.–23.12. vorgezogen** (der Rest folgt später):
  - nginx: h2c-Tunnel werden blockiert („h2c smuggling“, damit ließen sich Zugriffslisten und Auth-Prüfungen hinter
    dem Proxy umgehen).
  - Anmeldung: Die Antwortzeit verrät nicht mehr, ob ein Benutzer existiert. Eigene Token-Laufzeiten sind auch bei
    der Benutzerverwaltung gesperrt. Das Cookie-Secret wird wieder zufällig erzeugt, falls keins gesetzt ist.
  - Zugriffslisten: IP-Angaben werden strenger geprüft.
  - ACME-Location eines Hosts darf nur noch überschreiben, wer Zertifikate verwalten darf.
  - aws-lc 5.19 (TLS-Bibliothek von nginx), nginx-auth-ldap 1.4.1.

## 2026-12-19

### Upstream
- **Sicherheits-Fixes aus Upstream-`develop` vom 14.–19.12. vorgezogen** (der Rest folgt später, Upstream baut
  gerade an Load-Balancing und der Oberfläche):
  - nginx: Absturz im Modul headers-more bei Subrequests (z. B. Auth Request) behoben (Upstream #4324).
  - Anmeldung: Sitzungen werden in der Datenbank gespeichert, ein Token gilt nur in seiner neuesten Fassung,
    Anmeldungen mit längerer Gültigkeit als `TOKEN_MAX_EXPIRY` werden abgelehnt. Fehlgeschlagene und gedrosselte
    Anmeldungen werden protokolliert.
  - Zugriffslisten: Sehr alte Klartext-Passwörter werden beim Update automatisch gehasht.
  - aws-lc 5.18 (TLS-Bibliothek von nginx), certbot 5.12.1.

## 2026-12-16

### Neu
- **Eigene Versionsnummer:** Jedes Image hat jetzt eine Hotte-Version wie `2026.12.16-1` (Build-Datum und Nummer
  am Tag). Der Footer zeigt sie mit Link auf diesen Changelog, dazu den Upstream-Stand. „Update verfügbar“ meldet
  ein neueres Hotte-Image statt eines Upstream-Releases. Images gibt es zusätzlich unter `hotte-v<version>`.

### Geändert
- Footer: Neben der Hotte-Version steht deutlich „basiert auf NPMplus von ZoeyVid“ mit Links zum Original und
  zum Upstream-Stand.

### Behoben
- **ACME-Challenges an das Ziel weiterleiten:** Das Port-Feld lehnte seit dem Upstream-Update vom 13.12. jeden Port
  ab (rot markiert), die Option ließ sich nicht speichern.

## 2026-12-13

### Neu
- **Upstream-Bericht meldet Betas:** Erscheint bei Upstream eine Beta aus der neuen Linie, gibt es eine
  Benachrichtigung im Bericht. Ein Wechsel auf die Upstream-Releases kündigt sich so etwa eine Woche vorher an.

### Behoben
- Der Upstream-Bericht hielt eine Beta für das neueste Release, wenn sie jünger war.

### Geändert
- **UniFi Local DNS:** Die Verbindungsdaten (URL, API-Key usw.) liegen jetzt in einer eigenen Tabelle mit eigener API
  (`/api/unifi-dns/config`). Beim Update werden sie automatisch übernommen, in der Oberfläche ändert sich nichts.
- Die Admin-Seiten liegen jetzt unter `/admin/…` (z. B. `/admin/settings`, `/admin/logs`, `/admin/crowdsec`), Proxy-Hosts
  unter `/nginx/proxy-hosts`, Zertifikate unter `/nginx/certificates`. Alte Lesezeichen bitte anpassen.

### Upstream
- Auf Upstream-`develop` vom 13.12. (`b7ef3386`) nachgezogen, inklusive des großen Umbaus vom 04.12.; alle eigenen
  Funktionen übernommen. Wichtige Änderungen:
  - **Sicherheit:** Anmelde-Tokens werden mit HS512 signiert, **nach dem Update ist einmal eine neue Anmeldung
    nötig**. Die API gibt nur noch die nötigen Details heraus. Unbekannte Zertifikate werden beim Start entfernt.
    Das Passwort-Reset-Skript läuft in einer Transaktion. E-Mail-Adressen von Benutzern müssen eindeutig sein.
  - **TLS:** schwache („kleine“) Kurven sind standardmäßig abgeschaltet; betrifft nur sehr alte Clients.
  - nginx 1.31.11, aws-lc 5.17, certbot 5.11, Node.js 26.15, Alpine 3.25.
  - Einstellungen in eigenen Spalten statt im Feld `meta`, zwei Spalten der Locations umbenannt (automatische
    Migration).
  - Admins sehen alle Einträge; pro Host lässt sich ein (selbst erneuerndes) Dummy-Zertifikat auswählen.
  - Audit-Log speichert IP und User-Agent.

## 2026-12-04

### Neu
- **Starttest vor jeder Veröffentlichung:** Jedes neue Image wird im Build gestartet und muss samt eigener Funktionen
  antworten. Ein Image, das nicht startet, wird nicht mehr veröffentlicht; das letzte bleibt, und ein Issue meldet
  den Fehler.
- **Sicherheits-Updates schneller:** Haben Alpine-Pakete im Image Updates, wird noch in derselben Nacht neu gebaut
  statt erst am Sonntag.
- **Upstream-Bericht:** Ein Issue zeigt jede Nacht neue Upstream-Änderungen, hebt sicherheitsrelevante hervor
  (mit Benachrichtigung) und meldet, ob ein Wechsel auf die Upstream-Releases möglich ist.

### Upstream
- **Sicherheits-Fixes aus dem Upstream-Stand vom 04.12. vorgezogen:** Abmelden macht das Token sofort ungültig,
  OIDC-Anmeldung prüft die Cookies beim Rückruf, Reihenfolge der Benutzer bei Basic Auth bleibt erhalten.
- Auf Upstream-`develop` vom 27.11. (`fad39e17`) nachgezogen, alle eigenen Funktionen übernommen. Der große
  Upstream-Umbau vom 04.12. (Einstellungen, Locations, Alpine 3.25) folgt später. Wichtige Änderungen:
  - nginx 1.31.10.
  - Rotierte Logs werden komprimiert, neue Option `LOGROTATE_MAXSIZE`.
  - Domains in den Tabellen öffnen nur noch per `https`, wenn der Host ein Zertifikat hat.
  - OAuth2Proxy: Parameter wie `allowed_groups` pro Host bzw. Location über `$oauth2proxy_query`.
  - Auth-Request-Anbieter setzen den `Authorization`-Header auch bei gRPC.
  - DNS-Anbieter Neostrada, Übersetzungen für Portugiesisch (Brasilien) und Aserbaidschanisch.
  - Schreibweise „CrowdSec“/„AppSec“ in der Oberfläche.

## 2026-12-02

### Neu
- **Erklärungen zu den Proxy-Host-Optionen:** Neben den Optionen im Proxy-Host-Dialog (Reiter „Details“ und Custom
  Locations) steht jetzt ein ⓘ-Symbol. Ein Klick darauf erklärt kurz, was die Option bewirkt und wann man sie
  braucht, z. B. bei fancyindex, X-Frame-Options, Buffering, Komprimierung, CrowdSec oder Auth Request. Texte auf
  Deutsch und Englisch.

### Behoben
- **Zombie-Prozesse mit CrowdSec-Helfer:** Im Container `crowdsec` sammelten sich Zehntausende Zombie-Prozesse
  (rund 35.000 am Tag), bis Docker keine Prozesse mehr starten konnte. Das tägliche Update brach dann mit
  `pthread_create failed` ab. Ursache: Busybox-`timeout` im Helfer hinterlässt verwaiste Prozesse, und `crowdsec`
  räumt sie als PID 1 nicht ab. Der Dienst `crowdsec` läuft jetzt mit `init: true`. Bestehende Installationen: LXC
  neu starten, dann `install.sh --update`.

## 2026-11-23

### Neu
- **Log für das tägliche Update:** Der Cronjob schreibt seine Ausgabe samt Fehlermeldungen jetzt nach
  `/var/log/npmplus-hotte-update.log` (mit Zeitstempel und Exit-Code, ab 1 MB eine ältere Datei `.1`). Bisher ging
  die Ausgabe verloren. Bestehende Installationen bekommen das mit `install.sh --update`.
- `install.sh --update` schreibt einen vorhandenen Update-Job neu (die Einstellung zum Betriebssystem-Update bleibt).

## 2026-11-19

### Behoben
- **Start nach dem Upstream-Update:** Das Backend stürzte beim Start ab („argument handler must be a function“), die
  Oberfläche blieb auf „Loading“. Ursache: Die Routen von Log-Viewer, CrowdSec-Seite und UniFi-DNS-Status nutzten
  noch die alte Upstream-Schnittstelle für die Anmeldeprüfung.

### Upstream
- Auf den aktuellen Upstream-`develop` (`0bf9373f`) nachgezogen, alle eigenen Funktionen übernommen. Wichtige
  Upstream-Änderungen:
  - **Nicht abwärtskompatibel:** php-fpm ist nicht mehr im Image. Ist eine `PHP…`-Variable gesetzt, startet der
    Container nicht. Bei Bedarf einen eigenen php-fpm-Container nutzen.
  - **Nicht abwärtskompatibel:** Auth-Request-Anbieter (z. B. Authentik) geben keine Identitäts-Header mehr an das
    Ziel weiter.
  - `DISABLE_NGINX_BEAUTIFIER` entfällt.
  - Optionen umbenannt: „CrowdSec AppSec deaktivieren“ und „Request-Buffering deaktivieren“. Bestehende
    Einstellungen bleiben erhalten.
  - Eigene Location `/.well-known/acme-challenge/` möglich (hat Vorrang vor „ACME-Challenges weiterleiten“),
    Klonen für alle Host-Typen, mTLS-Anzeige in den Tabellen, TOTP-Status bei Benutzern, API-Doku im Frontend,
    weitere Prüfungen gegen Konfigurations-Injection durch Nicht-Admins.

### Geändert
- Der Browser-Tab zeigt den Seitentitel von Upstream („NPMplus – …“) statt „NPMplus · Hotte“.

## 2026-11-09

### Behoben
- **Installer, CrowdSec-Helfer:** In LXC-Containern (Proxmox) ohne pids-Controller brach `install.sh --update` beim
  Start von `crowdsec-helper` ab („pids.max: no such file or directory“). Der Installer prüft jetzt, ob Docker
  pids- und Speichergrenzen setzen kann, und lässt sie sonst weg.

## 2026-11-06

### Neu
- **CrowdSec-Seite, Ausnahmen:** IP-Adressen und Bereiche (IPv4/IPv6, CIDR) vom Bouncer und von AppSec ausnehmen,
  global oder nur für bestimmte Proxy-Hosts, z. B. die eigene feste IP, wenn AppSec große Uploads (über 10 MB)
  blockiert. Die eigene Adresse lässt sich mit einem Klick übernehmen
  ([Doku](docs/features.md#crowdsec-seite)).
- **CrowdSec-Seite, Einstellungen:** AppSec-Timeouts (Verbindung, Senden, Verarbeitung) und „Requests mit nicht
  lesbarem Body ablehnen“ einstellbar; ausgenommene Pfade werden jetzt geprüft.
- **CrowdSec-Seite, Allowlists:** zeigt die Allowlists der CrowdSec Local API mit ihren Einträgen und prüft, ob
  eine IP oder ein Bereich darauf steht.
- **CrowdSec-Seite, NPMplus-Allowlist:** eine echte CrowdSec-Allowlist (`npmplus`) direkt auf der Seite pflegen:
  IP oder Bereich mit Beschreibung und optionaler Gültigkeit hinzufügen oder entfernen, eigene IP mit einem Klick.
  Adressen darauf bekommen keine Sperren und AppSec prüft sie nicht. Status pro Eintrag
  ([Doku](docs/features.md#crowdsec-seite)).
- **CrowdSec-Seite, AppSec-Body-Limit:** bis zu welcher Größe AppSec Uploads prüft (1–1024 MB) und was mit größeren
  passiert (`partial`, `drop`, `allow`), für alle Hosts.
- **CrowdSec-Helfer:** neuer Container `crowdsec-helper`, der die beiden Einstellungen nach CrowdSec überträgt (ohne
  Docker-Socket für NPMplus). Die CrowdSec-Seite zeigt, ob er läuft
  ([Doku](docs/features.md#crowdsec-helfer)).

### Upstream
- Auf den aktuellen Upstream-`develop` (`c09fb53b`) nachgezogen, u. a. mit diesen Upstream-Änderungen: nur Admins
  dürfen erweiterte/eigene nginx-Konfigurationen bearbeiten (Schutz vor Konfigurations-Injection), Dialoge sind
  ohne Verwaltungsrecht schreibgeschützt, Bearbeiten-Knopf direkt in den Tabellen, Rückfrage vor dem Verwerfen
  ungespeicherter Änderungen, neue Favicons.

### Geändert
- **Installer:** AppSec prüft Request-Bodies jetzt bis **64 MB** und bei größeren nur den Anfang (`partial`), statt
  ab 10 MB zu blockieren. Gilt für neue Installationen und nach `install.sh --update`; vorhandene Einstellungen
  bleiben ([Doku](docs/installation.md#nach-der-installation)).
- **`install.sh --update`** erzeugt die `compose.yaml` mit den bisherigen Antworten neu (alte Fassung als `.bak`)
  und ergänzt so neue Dienste wie den CrowdSec-Helfer. Eigene Einstellungen bei NPMplus, CrowdSec, Guard und Helfer
  (Variablen, Ports, Volumes, weitere Schlüssel) und auf oberster Ebene bleiben erhalten (auch bei einem erneuten
  Lauf); vorher zeigt das Skript die Änderungen und fragt, falls etwas verloren ginge
  ([Doku](docs/installation.md#erneut-ausführen-updates-deinstallation)).
- **CrowdSec-Seite, Ausnahmen:** Bereiche dürfen höchstens `/16` (IPv4) bzw. `/32` (IPv6) groß sein (vorher `/8`
  bzw. `/16`). Größere, schon gespeicherte Ausnahmen wirken nicht mehr und sind markiert.
- **CrowdSec-Seite:** der Hinweis, AppSec prüfe Adressen auf einer Allowlist trotzdem, war falsch; aktuelle
  CrowdSec-Versionen überspringen sie.
- **ACME-Weiterleitung:** NPMplus beantwortet seine eigenen Challenges zuerst, alle anderen gehen an das Ziel
  (vorher umgekehrt). Upstream liefert Challenges jetzt aus einem Webroot statt zustandslos.
- Proxy-Host-Dialog: Tags, ACME-, CrowdSec- und UniFi-DNS-Felder sind ohne Verwaltungsrecht ebenfalls gesperrt.

## 2026-10-29

### Behoben
- **CrowdSec-Seite:** Machine-Login schlug immer mit „401 incorrect Username or Password“ fehl, obwohl Login und
  Passwort stimmten (die LAPI lehnte die Kennung von NPMplus ab). Bannen, Entbannen und Alerts funktionieren jetzt.
- **Installer:** Wird der Machine-Login der CrowdSec-Seite abgelehnt (Passwort passt nicht mehr zur Datei), legt
  `install.sh --update` ihn neu an, statt ihn als eingerichtet zu melden.
- **Doku:** Anleitung für den Machine-Login von Hand korrigiert. Das Passwort wird nicht in den Einstellungen
  eingetragen, NPMplus liest es aus `lapi-credentials.yaml`.

## 2026-10-28

### Neu
- **UniFi Local DNS:** erkennt einen UniFi API Guard hinter der Gateway-URL, zeigt dessen Version und verlinkt
  direkt zur Guard-Verwaltung.
- **CrowdSec-Seite:** eigener Menüpunkt mit aktiven Bans (manuell bannen und entbannen), Alerts (angegriffene Hosts
  und Pfade) und den Bouncer-Einstellungen, ohne Neustart ([Doku](docs/features.md#crowdsec-seite)).
- **Proxy-Hosts:** CrowdSec-Bouncer pro Host abschaltbar.
- **Installer:** legt mit CrowdSec auch den Machine-Login für die CrowdSec-Seite an.
- **Installer für Alpine:** `install.sh` läuft jetzt auch auf Alpine 3.20+; `proxmox.sh` legt standardmäßig einen
  Alpine-LXC an (kleiner, schneller Start), Debian bleibt wählbar (`CT_OS`).
- **Übernahme einer vorhandenen Installation** (z. B. per community-scripts): Umgebungsvariablen, Zusatz-Volumes,
  DNS und Guard werden übernommen, die Daten in `/opt/npmplus` bleiben, alter Update-Job wird ersetzt, Rückweg wird
  angezeigt.
- **`install.sh --update`:** System- und Container-Update in einem Befehl; optional tägliches System-Update
  (`AUTO_OS_UPDATE`).
- **Installer:** ein Befehl für Proxmox VE (legt einen Debian-LXC an) oder für vorhandene Debian/Ubuntu-Systeme.
  Fragt nach UniFi API Guard, CrowdSec und automatischen Updates, installiert Docker und richtet alles ein
  ([Anleitung](docs/installation.md)).
- **Referenz-Konfiguration** `deploy/compose.yaml` mit optionalen Blöcken für UniFi API Guard und CrowdSec.
- **UniFi API Guard:** neues Begleitprojekt, ein Rechte-Proxy für die UniFi-API. NPMplus bekommt damit einen Key,
  der nur die DNS-Einträge der eigenen Domains ändern darf ([Projekt](https://github.com/Hotte512/unifi-api-guard)).
- **Zugriffslisten:** Spalte „Proxy-Hosts“ zeigt, welche Hosts und Locations die Liste verwenden; ein Klick öffnet
  den Host. Die Suche findet auch diese Domains.
- **Zugriffslisten:** Feld „Beschreibung“, angezeigt unter dem Namen und durchsuchbar.

### Geändert
- Doku: UniFi API Guard v1.2.0 empfohlen (Sicherheitsfixes, nötig für die Erkennung und den Link zur
  Guard-Verwaltung).
- Installer: ein erneuter Lauf übernimmt die bisherigen Antworten und zusätzliche Einträge der `compose.yaml`.
- README: Haftungsausschluss und Hinweis auf die Entwicklung mit KI-Unterstützung (deutsch und englisch).
- Doku UniFi Local DNS: richtige Gateway-URL mit Guard auf demselben Host (`http://127.0.0.1:8090`).
- Installationsanleitung: Abschnitt Fehlersuche (u. a. versehentlicher Lauf auf dem Proxmox-Host), Hinweise
  zu den CrowdSec-Kennzahlen.
- README überarbeitet: Installation, Hinweis auf den UniFi API Guard, Build-Stand (derzeit Upstream `develop`,
  später Release), kurze englische Zusammenfassung.
- Doku UniFi API Guard v1.1.0: Regeln lassen sich im Formular auf der Key-Seite ändern (JSON bleibt als
  Expertenmodus); Installations- und Funktionsdoku ergänzt. Das Guard-Image `latest` ist jetzt v1.1.0.
- README: Sprachwahl oben (Deutsch/Englisch), englische Fassung als `README.en.md`.

### Behoben
- **Sicherheit, UniFi Local DNS:** Nur Admins können den lokalen DNS-Eintrag eines Proxy-Hosts einschalten oder
  ändern; bei Hosts mit aktivem Eintrag auch Domainnamen und Ziel-Host. Vorher konnte jeder Nutzer mit dem Recht
  „Proxy-Hosts verwalten“ für beliebige freie Domains LAN-weite DNS-Einträge anlegen.
- **Sicherheit, UniFi Local DNS:** Das Zertifikat des Gateways lässt sich per SHA-256-Fingerprint festlegen
  (selbstsignierte Zertifikate). Ohne Prüfung warnt die Einstellungsseite und bietet den zuletzt gesehenen
  Fingerprint zum Übernehmen an. Gilt auch für die Erkennung des UniFi API Guard.
- Installer: Zusatzdienste der alten Installation (z. B. `geoipupdate` für GeoIP) werden bei der Übernahme
  mitgenommen und bei jedem weiteren Lauf behalten; mit `IMPORT_FROM` lassen sie sich nachträglich holen.
- Installer: Der Probelauf (`DRY_RUN`) bricht nicht mehr ab, wenn `jq` fehlt, und zeigt übernommene Werte nur als `***`.
- Installer: Ein vorübergehender Fehler beim Laden der Images lässt eine Übernahme nicht mehr halb fertig zurück.
- Installer: liest das Einrichtungs-Token des Guards aus der neuen Datei `setup-token`; bei fehlendem Token
  nennt er den `chown`-Befehl für das Datenverzeichnis.
- Installer: `install.sh` bricht auf einem Proxmox-VE-Host ab und verweist auf `proxmox.sh` (Docker auf dem Host
  würde die Netze der VMs und LXCs stören).
- Installer: zeigt beim Warten auf Netzwerk, NPMplus und CrowdSec den Fortschritt an statt stumm zu wirken; keine
  Locale-Warnungen mehr in frischen LXC-Containern.
- **Sicherheit:** Der UniFi-API-Key konnte im Log (Konsole und Log-Viewer) erscheinen, wenn das Speichern der
  Einstellung an einem Datenbankfehler scheiterte. API-Keys werden jetzt in allen Logzeilen maskiert. Wer den Key
  im Log gesehen hat, sollte ihn im UniFi-Gateway neu erzeugen.

## 2026-10-27

### Neu
- **UniFi Local DNS:** lokale DNS-Einträge für Proxy-Hosts auf einem UniFi-Gateway (Ziel: NPMplus-Adresse,
  Ziel-Host oder eigenes Ziel), Einstellungsseite mit Übersicht aller Einträge und „Jetzt synchronisieren“,
  DNS-Badge in der Host-Liste, Statuszeile im Proxy-Host-Dialog.
- **UniFi Local DNS:** einstellbare TTL, Standard „Auto“ wie in der UniFi-Oberfläche.
- **UniFi Local DNS:** vorhandene identische Einträge werden übernommen statt als Konflikt gemeldet.
- **http.net** als DNS-Anbieter für Let's-Encrypt-DNS-Challenges, beschränkt auf erlaubte Zonen.
- **ACME-Weiterleitung:** eigener Port für Challenges am Ziel-Host.
- **Hotte-Logo** im Header und im Seitentitel.
- **Proxy-Host-Tabelle:** kompakte zweizeilige Darstellung, Spalten ein-/ausblendbar.

### Geändert
- Hotte-Logo neu gestaltet: petrolfarbenes „H“-Monogramm.
- ACME-Weiterleitung an das neue Upstream-Verfahren angepasst: erst das Ziel fragen, bei Fehler antwortet NPMplus.
- Build: baut den Feature-Branch unverändert, Upstream wird gezielt übernommen; wöchentlicher Neubau am Sonntag.

### Behoben
- UniFi Local DNS: Einträge wurden abgelehnt, weil die TTL fehlte.
- Log-Viewer: die eigenen Abfragen des Log-Viewers tauchten im Textfilter auf.

### Upstream
- Basis auf `develop` `50adf2a8` aktualisiert (u. a. zustandslose ACME-Challenges, Dateien unter `/data/nginx`).

## 2026-10-26

### Neu
- **Proxy-Hosts:** Beschreibung, Tags, Sortierung nach Basis-Domain, Gruppierung (Gruppe, Basis-Domain, Ziel, Tag).
- **ACME-Weiterleitung:** http-01-Challenges optional an das Ziel weiterleiten.
- **Log-Viewer** für nginx-, Certbot- und NPMplus-Logs.
- Nächtlicher Build des eigenen Images `ghcr.io/hotte512/npmplus:hotte-main`.
