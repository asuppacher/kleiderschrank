# Kleiderschrank-App – Projektbriefing

Diese Datei beschreibt Ziel, Umfang und Regeln des Projekts. Lies sie vollständig, bevor du
Code schreibst, und halte dich an sie. Bei Unklarheiten: fragen statt annehmen.

Stand: Version 1, abgestimmt im Chat am 10.12.2026 (ersetzt das ursprüngliche PDF-Briefing).

## Ziel

Eine persönliche, schön geordnete Sammlung meiner Kleidung – mit Bild zu jedem Teil, sortiert
in einem Kategorienbaum. Dazu ein Zufallsgenerator („Würfeln“), der mir neue Anstöße gibt, was
ich tragen könnte. Die App soll Spaß machen und Mode ein bisschen zum Spiel machen.

**Ausdrücklich NICHT gewünscht:** Outfit-Planung, Kalender, KI-Outfitvorschläge, Statistiken,
Kaufempfehlungen. Das Kombinieren bleibt in meinem Kopf. Die App würfelt nur einzelne Teile und
zeigt sie an.

Nicht erfasst werden: Unterwäsche, Socken, Sportkleidung.

## Nutzer und Plattform

- iPhone. Die App läuft als Web-App (PWA), installiert auf dem Homescreen.
- Später soll die App offen für andere sein: Code öffentlich auf GitHub, jeder legt seinen
  eigenen Schrank an. Version 1 ist nur für mich.
- Umfang: mindestens 1.000, eher bis 2.000 Teile mit Bild. Die App muss dabei flüssig bleiben.
- Ich bediene alles selbst in der App (Teile, Kategorien, Farben) – nicht über den Chat.

## Funktionen Version 1

### 1. Kleidungsstück (Teil)

Felder:

| Feld | Pflicht | Hinweis |
|---|---|---|
| Bild | ja | freigestelltes PNG, siehe „Bilder“ |
| Name | ja | Freitext |
| Marke | nein | eigenes Feld, filterbar; ohne Eintrag wird „?“ angezeigt |
| Zustand | ja | genau eine Option: **Neukauf** oder **Vintage**; Voreinstellung Neukauf |
| Primärfarbe | ja | aus der Farbliste |
| Sekundärfarbe | nein | aus der Farbliste |
| Kategorie | ja | immer genau eine Kategorie der **tiefsten Ebene** (Blatt im Baum) |
| Erstellt am / Geändert am | automatisch | gespeichert, nicht angezeigt |

- Eine Beschreibung gibt es nicht (alles Wichtige steht im Namen).
- Anzeige des Namens: „Name (Marke)“, ohne Marke „Name (?)“. Intern bleibt die Marke leer.
- Beim Eintippen der Marke werden bereits verwendete Marken vorgeschlagen.
- Alle Felder einschließlich Bild sind in der App änderbar. Löschen nur mit Rückfrage.

**Detailansicht** von oben nach unten: großes Bild, „Name (Marke)“, Neukauf/Vintage, Farben als
farbige Punkte mit Namen, klein der Kategoriepfad (antippen springt in die Kategorie). Dazu
Bearbeiten und Löschen.

### 2. Kategorienbaum

- Beliebig tief verschachtelt.
- In der App anlegen, umbenennen, verschieben (anderer Elternknoten), sortieren und löschen.
- **Teile liegen nur in Kategorien ohne Unterkategorien** (tiefste Ebene).
- Wird in einer Kategorie, in der Teile liegen, eine Unterkategorie angelegt (oder eine
  Kategorie dorthin verschoben), fragt die App, in welche Unterkategorie die Teile wandern.
- Löschen: Leere Kategorien mit Rückfrage. Liegen Teile darin, wird gefragt, in welche andere
  Kategorie der tiefsten Ebene sie wandern. Hat sie Unterkategorien, wird gefragt, wohin diese
  verschoben werden. **Niemals stillschweigend Teile löschen.**
- Eine Kategorie zeigt in der Sammlung ihre eigenen Teile und die aller Unterkategorien.

**Startkategorien** (werden beim ersten Start einmalig angelegt, danach frei änderbar):

- Oberteile
  - Jacken: Stoff (dünn), Stoff (dick), Jeans, Leder, Mäntel
  - Pullover: Pullover (Standard), Pullover (Strick), Hoodies
  - Shirts: Langarm, T-Shirts (Oversized), T-Shirts (Regular), T-Shirts (Slim)
  - Tanktops
  - Hemden: Langarm, Kurzarm (Langarm ohne weitere Unterteilung; die frühere Aufteilung
    Formell/Casual wird auf bestehenden Geräten einmalig zusammengeführt, siehe
    `src/domain/migrations.ts`)
- Unterteile
  - Lange Hosen: Jeans, Cargohosen, Stoffhosen, Anzughosen
  - Kurze Hosen
- Schuhe: Sneaker, Boots, Flache Lederschuhe, Offene Schuhe
- Accessoires
  - Schmuck: Uhren, Ketten, Armbänder, Ringe
  - Kopfbedeckungen: Basecaps, Beanies, Sonstiges
  - Schals
  - Gürtel
  - Sonnenbrillen
  - Sonstiges: Krawatten, Fliegen, Tücher, Sonstiges
- Anzüge: Zweiteiler (Sakko und Hose), Sakkos (nur Sakko)

### 3. Farben

- Farbliste in der App änderbar: hinzufügen, umbenennen, Farbton ändern, löschen, sortieren.
- Darstellung immer als farbiger Punkt.
- Löschen einer Farbe, die noch bei Teilen vergeben ist: Rückfrage nach einer Ersatzfarbe
  (bei Sekundärfarbe alternativ „keine“).
- Startliste: Schwarz, Weiß, Grau, Beige, Braun, Dunkelblau, Blau, Hellblau, Grün, Oliv, Rot,
  Bordeaux, Rosa, Lila, Gelb, Orange, Gold, Silber.

### 4. Bilder

- Bilder kommen bereits freigestellt (transparenter Hintergrund, PNG) aus der Dateien-App.
- Die App speichert sie als WebP mit Alpha-Kanal, längste Kante max. 1.600 px, und erzeugt
  zusätzlich ein Vorschaubild (ca. 400 px) für Raster-Ansichten.
- Safari kann WebP ggf. nicht selbst erzeugen: dann übernimmt ein eingebauter
  WebAssembly-Encoder (offline).
- Die Hintergrundfarbe der Darstellung ist eine Einstellung (Standard: Schwarz). Sie wird nie
  ins Bild eingebrannt.

### 5. Hinzufügen / Schnellerfassung

- Ein oder mehrere Bilder auf einmal auswählen, danach ein Bildschirm pro Bild mit allen
  Pflichtfeldern („Speichern & weiter“, „Überspringen“). Bei einem Bild ist es ein Bildschirm.
- Die Kategorie des vorherigen Teils ist vorausgewählt.
- Abbrechen: bereits gespeicherte Teile bleiben erhalten.

### 6. Sammlung ansehen

- Raster mit Vorschaubildern (3 pro Reihe, nur Bilder, neueste zuerst), virtualisiert.
- Navigation durch den Kategorienbaum (Pfad oben, Unterkategorien als Chips).
- Suchfeld: sucht in Name und Marke (innerhalb der aktuellen Kategorie).
- Filter: Farbe, Marke (inkl. „?“ = ohne Marke), Neukauf/Vintage.

### 7. Filterlogik (Sammlung und Würfel)

- Innerhalb einer Gruppe gilt „oder“, zwischen Gruppen „und“.
- Farbe trifft zu, wenn Primär- **oder** Sekundärfarbe gewählt ist.
- Kategorien (nur Würfel): im Baum ein- und ausschließen; eine gewählte Kategorie schließt ihre
  Unterkategorien ein, einzelne Unterkategorien lassen sich wieder ausschließen. Keine Auswahl
  = alle Kategorien.

### 8. Zufallsgenerator („Würfeln“)

- Eigener Tab, Symbol nur ein Würfel.
- Plätze: jeder Platz hat eigene Filter (Kategorien, Farben, Marke, Neukauf/Vintage) und eine
  Anzahl (z. B. „2 × Accessoires“). Ein Platz ohne Filter = Alles.
- Ergebnis groß anzeigen. Einzelne Teile festhalten und den Rest neu würfeln; einzelne Teile
  gezielt neu würfeln.
- Kein Teil doppelt in einem Wurf. Ist eine Auswahl leer oder zu klein, verständlich darauf
  hinweisen.
- Würfel-Einstellungen als Vorlagen speichern (z. B. „Oberteil + Hose“).
- Kurze, schöne Würfel-Animation. Kein Verlauf, keine Planung.

### 9. Export und Import

- „Exportieren“: ZIP-Datei mit `data.json` und Ordner `images/`. Format offen, dokumentiert
  (`docs/export-format.md`) und ohne die App lesbar. `data.json` enthält `schemaVersion`.
- „Importieren“: stellt aus einer solchen ZIP-Datei alles vollständig wieder her; ersetzt nach
  Rückfrage alle vorhandenen Daten.
- Muss auch bei 2.000 Teilen (mehrere hundert MB) auf dem iPhone funktionieren.

### 10. Einstellungen

Kategorien, Farben, Hintergrundfarbe, Exportieren, Importieren, Beispieldaten laden/entfernen.

## Technik

- **PWA:** Manifest mit `display: standalone`, Service Worker, offline-fähig, installierbar.
  Mobile-first, Safe Areas des iPhones beachten. Name auf dem Homescreen: „Kleiderschrank“.
- **Stack:** Vite + TypeScript + React. Dexie (IndexedDB), @tanstack/react-virtual,
  @jsquash/webp, fflate, vite-plugin-pwa.
- **Speicherung V1:** lokal über IndexedDB. Beim Start `navigator.storage.persist()` anfordern.
- **Speicher-Schicht gekapselt:** Alle Lese- und Schreibzugriffe laufen über die
  Repository-Schnittstelle (`src/data/repository.ts`). Die Oberfläche greift nie direkt auf
  IndexedDB zu. Grund: späterer Austausch gegen Supabase ohne Änderung der Oberfläche.
  Fachregeln (Blatt-Regel, Löschen mit Umzug) liegen in `src/domain/`.
- **Datenmodell (schemaVersion 1):**
  - `Category { id, name, parentId: UUID | null, sortOrder }`
  - `Color { id, name, hex, sortOrder }`
  - `Item { id, name, brand: string | null, condition: 'new' | 'vintage', primaryColorId,
    secondaryColorId: UUID | null, categoryId, imageId, isSample?, createdAt, updatedAt }`
  - `DiceTemplate { id, name, slots: DiceSlot[], createdAt, updatedAt }`
  - Bilder (Original und Vorschau) als Blobs in eigenen Speichern, verknüpft über `imageId`.
  - IDs immer als UUID.
- **Performance:** Raster mit Vorschaubildern, virtualisiert, Bilder werden nur geladen, wenn
  sie sichtbar sind.
- **Hosting:** GitHub Pages (Deploy über GitHub Actions aus `main`).
- **Sprache:** Oberfläche Deutsch, Code und Bezeichner Englisch. Texte zentral in
  `src/i18n/de.ts`.
- **Design:** helles Beige mit schwarzer Schrift, ruhig, die Bilder stehen im Mittelpunkt
  (Hauptknöpfe schwarz mit beiger Schrift). Der Bildhintergrund bleibt eine eigene Einstellung.

## Arbeitsregeln

- In kleinen Schritten arbeiten. Nach jedem Schritt ist die App lauffähig. Git-Commit mit klarer
  Beschreibung nach jedem Schritt.
- Änderungen am Datenmodell nur mit Migration und erhöhter `schemaVersion`. Niemals vorhandene
  Daten verwerfen.
- Testdaten nur über „Beispieldaten laden“; sie sind mit `isSample: true` markiert und lassen
  sich gezielt entfernen.
- Nichts einbauen, was hier nicht steht oder nicht mit mir abgesprochen ist.
- Korrekte, präzise Fachbegriffe verwenden.

## Später (nicht Version 1)

- Datensicherung: Online-Datenbank (Supabase) als Hauptspeicher, lokale Kopie auf dem iPhone,
  regelmäßiges Backup als ZIP in iCloud Drive mit monatlicher Erinnerung. Achtung:
  Supabase-Gratisprojekte werden bei Inaktivität pausiert und haben keine täglichen Backups.
- Freistellen direkt in der App (im Browser, ohne Server).
- Mehrere Nutzer, Veröffentlichung für andere, Wahl einer Open-Source-Lizenz.
