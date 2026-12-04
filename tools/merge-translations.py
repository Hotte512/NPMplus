#!/usr/bin/env python3
"""Git-Merge-Treiber für die Übersetzungsdateien (frontend/translations/ui/*.json).

Führt Schlüssel einzeln zusammen statt Zeilen: Ergänzt eine Seite einen Schlüssel, kommt er dazu; ändern beide Seiten
denselben Schlüssel unterschiedlich, gewinnt die aktuelle Seite (beim Cherry-Pick: Upstream samt bisher übernommener
Commits) und der Schlüssel wird gemeldet. Ausgabe sortiert und formatiert wie Upstream (Tabs, sortierte Schlüssel).

Aufruf durch git: merge-translations.py %O %A %B  (Basis, aktuelle Fassung = Ergebnis, andere Fassung)
"""
import json
import sys


def load(path):
    with open(path, encoding="utf-8") as f:
        text = f.read()
    return json.loads(text) if text.strip() else {}


def main():
    base_path, ours_path, theirs_path = sys.argv[1:4]
    try:
        base, ours, theirs = load(base_path), load(ours_path), load(theirs_path)
    except (OSError, ValueError) as err:
        print(f"merge-translations: {err}", file=sys.stderr)
        return 1
    if not all(isinstance(d, dict) for d in (base, ours, theirs)):
        return 1
    missing = object()
    result = {}
    for key in set(base) | set(ours) | set(theirs):
        b, o, t = base.get(key, missing), ours.get(key, missing), theirs.get(key, missing)
        if o == t or t == b:
            value = o
        elif o == b:
            value = t
        else:
            print(f"merge-translations: {key} changed on both sides, keeping the current value", file=sys.stderr)
            value = o
        if value is not missing:
            result[key] = value
    with open(ours_path, "w", encoding="utf-8") as f:
        f.write(json.dumps(dict(sorted(result.items())), ensure_ascii=False, indent="\t") + "\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
