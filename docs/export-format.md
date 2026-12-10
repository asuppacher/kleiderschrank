# Exportformat (schemaVersion 1)

„Einstellungen › Exportieren“ erzeugt eine ZIP-Datei `kleiderschrank-export-JJJJ-MM-TT.zip`.
Das Format ist offen und ohne die App lesbar.

```
data.json                       alle Daten (JSON, UTF-8)
LIESMICH.txt                    kurze Beschreibung
images/<imageId>.webp           Bild eines Teils (WebP mit Alpha-Kanal, längste Kante ≤ 1.600 px)
images/thumbs/<imageId>.webp    Vorschaubild (≈ 400 px)
```

Die Dateien sind unkomprimiert gespeichert (die Bilder sind bereits komprimiert). Beim Import
werden auch komprimierte (Deflate) ZIP-Dateien gelesen.

## data.json

```jsonc
{
  "format": "kleiderschrank-export",
  "schemaVersion": 1,
  "exportedAt": "2026-12-10T12:00:00.000Z",
  "app": { "name": "Kleiderschrank", "version": "0.1.0" },
  "settings": { "imageBackground": "#000000" },
  "categories": [Category, …],
  "colors": [Color, …],
  "items": [Item, …],
  "diceTemplates": [DiceTemplate, …]
}
```

Alle IDs sind UUIDs, alle Zeitangaben ISO 8601 (UTC).

### Category

| Feld | Typ | Bedeutung |
|---|---|---|
| `id` | UUID | |
| `name` | string | |
| `parentId` | UUID \| null | Oberkategorie, `null` = oberste Ebene |
| `sortOrder` | number | Reihenfolge unter Geschwistern (aufsteigend) |

### Color

| Feld | Typ | Bedeutung |
|---|---|---|
| `id` | UUID | |
| `name` | string | z. B. „Dunkelblau“ |
| `hex` | string | Farbton, z. B. `#1f2d52` |
| `sortOrder` | number | Reihenfolge (aufsteigend) |

### Item (Teil)

| Feld | Typ | Bedeutung |
|---|---|---|
| `id` | UUID | |
| `name` | string | Pflicht |
| `brand` | string \| null | Marke; `null` = keine Angabe (Anzeige „?“) |
| `condition` | `"new"` \| `"vintage"` | Neukauf oder Vintage |
| `primaryColorId` | UUID | Pflicht, verweist auf `colors` |
| `secondaryColorId` | UUID \| null | optional |
| `categoryId` | UUID | Kategorie der tiefsten Ebene |
| `imageId` | UUID | Bild unter `images/<imageId>.webp` |
| `isSample` | boolean (optional) | nur bei Beispieldaten `true` |
| `createdAt` / `updatedAt` | string | ISO 8601 |

### DiceTemplate (Würfel-Vorlage)

| Feld | Typ | Bedeutung |
|---|---|---|
| `id` | UUID | |
| `name` | string | z. B. „Oberteil + Hose“ |
| `slots` | DiceSlot[] | Plätze |
| `createdAt` / `updatedAt` | string | ISO 8601 |

`DiceSlot { id, count, filter }`, `filter`:

| Feld | Typ | Bedeutung |
|---|---|---|
| `categoryMarks` | `{ [categoryId]: "include" \| "exclude" }` | leer = alle Kategorien; die nächstgelegene markierte Kategorie im Pfad entscheidet |
| `colorIds` | UUID[] | leer = alle; trifft Primär- oder Sekundärfarbe |
| `brandKeys` | string[] | Marke in Kleinbuchstaben, `""` = ohne Marke |
| `conditions` | (`"new"` \| `"vintage"`)[] | leer = beide |

## Versionen

`schemaVersion` wird nur zusammen mit einer Migration erhöht. Ältere Exporte werden beim
Import auf den aktuellen Stand gebracht; Exporte aus einer neueren App-Version werden abgelehnt.
