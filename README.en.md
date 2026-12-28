[🇩🇪 Deutsch](README.md) · 🇬🇧 English

# NPMplus · Hotte

A community build of [NPMplus](https://github.com/ZoeyVid/NPMplus) (a reverse proxy with a web UI, fork of
Nginx Proxy Manager) with extra features for homelabs and UniFi networks: tags and notes for proxy hosts, a
log viewer, local DNS records on UniFi gateways (optionally through the permission proxy
[UniFi API Guard](https://github.com/Hotte512/unifi-api-guard)), Pi-hole or AdGuard Home, access lists with a preview,
DynDNS names and per-list country exceptions, ACME pass-through and an http.net DNS provider.
Ready-made Docker image: `ghcr.io/hotte512/npmplus:hotte-stable` (released after 3 days; newest build: `:hotte-main`).

There is a one-line installer for Proxmox LXC with optional CrowdSec and UniFi API Guard, see
[docs/installation.md](docs/installation.md) (German). The docs are in German; issues in English are welcome.

- **Installation:** [docs/installation.md](docs/installation.md) (German)
- **Features and usage:** [docs/features.md](docs/features.md) (German)
- **Changes:** [CHANGELOG.md](CHANGELOG.md)
- **Build, branches, upstream updates:** [docs/development.md](docs/development.md) (German)

## Overview of the extensions

| Area | Feature |
| --- | --- |
| Proxy hosts | Notes, tags, grouping, compact table with columns that can be shown or hidden |
| Proxy hosts | Wide two-column dialog, ⓘ explanations of the options (including TLS) |
| Proxy hosts | Forward ACME http-01 challenges to the target (dedicated port) |
| Proxy hosts | Local DNS record on a UniFi gateway (UniFi Network 9.4+, optionally through the [UniFi API Guard](https://github.com/Hotte512/unifi-api-guard)), a Pi-hole (v6+) or AdGuard Home |
| Access lists | Proxy hosts that use a list; details via ⓘ; turn a list off or suspend it per host |
| Access lists | Preview "who gets in?" with a test visitor and a table of typical combinations |
| Access lists | Hostnames (e.g. DynDNS) as rules, resolved every 5 minutes, current address shown |
| Access lists | Optionally allow a list's IP rules even from blocked countries |
| Certificates | DNS challenge via http.net, restricted to allowed zones |
| Logs | Log viewer for nginx, Certbot and NPMplus logs; API keys are masked in the log |
| UI | Hotte logo, Hotte version and channel in the footer with update hint, second menu bar for sub pages |
| Installation | Installer for Proxmox LXC and existing Debian/Ubuntu systems, optionally with CrowdSec and UniFi API Guard; `npmplus-hotte` command for updates, channel, versions, backup and rollback |
| Updates | Anonymous usage count (can be turned off, see below) |
| Updates | Channels `stable` (released after 3 days) and `main`, nightly update, upstream report with security hints |

All features of NPMplus itself (CrowdSec, hardened TLS, HTTP/3, …) are retained.

## Installation

**Proxmox VE** – run on the host; creates a Debian LXC and installs everything inside it:

```bash
bash -c "$(curl -fsSL https://raw.githubusercontent.com/Hotte512/NPMplus/claude/hotte-ci/install/proxmox.sh)"
```

**Existing LXC or VM** (Debian 12/13, Ubuntu 22.04/24.04) – run as root:

```bash
bash -c "$(curl -fsSL https://raw.githubusercontent.com/Hotte512/NPMplus/claude/hotte-ci/install/get.sh)"
```

The installer asks whether to set up the **UniFi API Guard** and **CrowdSec** as well, installs Docker if needed and
writes a `compose.yaml`. For details, unattended installation and uninstallation, see
[docs/installation.md](docs/installation.md) (German).

**Manually:** [deploy/compose.yaml](deploy/compose.yaml) is the reference configuration with commented-out blocks
for the Guard and CrowdSec. An existing NPMplus can be switched over by just swapping the image:

```yaml
services:
  npmplus:
    image: ghcr.io/hotte512/npmplus:hotte-stable
    pull_policy: always
```

## UniFi API Guard (optional, recommended with local DNS on UniFi)

UniFi API keys have no permission levels: anyone who steals the key from NPMplus could reconfigure the entire
firewall. The [UniFi API Guard](https://github.com/Hotte512/unifi-api-guard) is a small permission proxy placed in
front of it. NPMplus gets its own key, which may only create, change and delete DNS records for its own domains.
If the Guard runs on the same host, it is reachable locally only (`http://127.0.0.1:8090`). Setup:
[Guard guide](https://github.com/Hotte512/unifi-api-guard/blob/main/docs/anleitung.md) (German).
Create the key in the Guard using the template "Lokale DNS-Einträge" ("Local DNS records"), which sets the rules
automatically. As of Guard v1.1.0, rules can later be changed in the form on the key page, without JSON. The
version is shown in the Guard's footer.
Guard **v1.2.0 or newer** is recommended: it contains security fixes, and only from this version on does NPMplus
detect the Guard and link to its administration. With the image tag `latest` (the installer default),
`install.sh --update` fetches it automatically.

## Build status

The image is currently built from the upstream branch **`develop`** (plus the custom features), because the current
upstream release still comes from the old code line. Once a release on the new line appears, the build will switch
to a **release base**. Background: [docs/development.md](docs/development.md) (German).

## Updates

The installer can set up a daily update. Manually, choosing channel or version:

```bash
npmplus-hotte
```

**Backup and rollback:** before every update `npmplus-hotte` backs up the NPMplus data and the `compose.yaml` (the
daily update only when there is a new image; the last 5 are kept). If something goes wrong, `npmplus-hotte rollback`
returns to the data and version from before. Details (German):
[docs/installation.md](docs/installation.md#sicherung-und-zurückrollen).

## Anonymous usage count

To roughly see how many installations exist, NPMplus Hotte **downloads a 1-byte file once a day** from the GitHub
release [`usage-ping`](https://github.com/Hotte512/NPMplus/releases/tag/usage-ping) (`ping-stable` or `ping-main`,
depending on the channel). GitHub counts the downloads; that number is the only result.

- **Nothing is sent:** no ID, no host name, no domains, no configuration. The request only carries the user agent
  `NPMplus-Hotte/<version>`.
- **What GitHub sees:** as with any download, the IP address and the time. The project gets no IP addresses, only the
  download count per file, which is public through the GitHub API.
- **On by default.** Turn it off under **Settings › Hotte › "Count this installation (anonymous)"** or permanently with
  `HOTTE_USAGE_PING=false` under `environment` of `npmplus` in the `compose.yaml`. The installer mentions it at the end.
- It is an estimate only: installations without internet access or with the count switched off are missing, a restart
  can count an installation twice on one day.

## Disclaimer and notes

- **No warranty, no liability.** Private hobby project. Use at your own risk; before changing a live system, make a
  backup or a Proxmox snapshot. No liability is accepted for damage, data loss or outages.
- **Developed with AI assistance.** Code, scripts and docs are produced with the help of AI (Claude); they are
  reviewed and tested but may still contain mistakes. Read scripts before running them.
- **Not affiliated with NPMplus upstream** – please report issues with this variant here, not to NPMplus.
- License as NPMplus (AGPL-3.0, parts MIT).
