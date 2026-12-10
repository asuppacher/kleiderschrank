# Kleiderschrank

Ein digitaler Kleiderschrank als Web-App (PWA) fürs iPhone: jedes Kleidungsstück mit Bild,
sortiert in einem frei änderbaren Kategorienbaum – und ein Würfel, der zufällig Teile zieht.

Alle Daten bleiben lokal auf dem Gerät (IndexedDB). Sicherung über „Exportieren“ (ZIP).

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
