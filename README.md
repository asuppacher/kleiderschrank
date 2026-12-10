# Kleiderschrank

Ein digitaler Kleiderschrank als Web-App (PWA) fürs iPhone: jedes Kleidungsstück mit Bild,
sortiert in einem frei änderbaren Kategorienbaum – und ein Würfel, der zufällig Teile zieht.

Alle Daten bleiben lokal auf dem Gerät (IndexedDB). Sicherung über „Exportieren“ (ZIP).

## Auf dem iPhone installieren

1. Die veröffentlichte Adresse (GitHub Pages) in **Safari** öffnen.
2. Teilen-Symbol › **Zum Home-Bildschirm**.
3. Die App vom Homescreen starten – sie läuft dann wie eine eigene App, auch offline.

Wichtig: Die Daten liegen nur auf dem Gerät. Regelmäßig unter *Einstellungen › Exportieren*
eine Sicherung anlegen (z. B. in iCloud Drive). Wer die App vom Homescreen löscht, löscht auch
ihre Daten.

## Entwicklung

```bash
npm install
npm run dev      # Entwicklungsserver
npm test         # Tests
npm run build    # Produktions-Build nach dist/
```

Das Projektbriefing steht in [`CLAUDE.md`](CLAUDE.md), das Exportformat in
[`docs/export-format.md`](docs/export-format.md).

## Veröffentlichung

Jeder Push auf `main` baut die App und veröffentlicht sie über GitHub Actions auf GitHub Pages
(Einstellung: *Settings → Pages → Source: GitHub Actions*).
