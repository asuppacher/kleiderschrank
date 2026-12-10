// All user-facing texts live here, so further languages can be added later.
export const de = {
  appName: 'Kleiderschrank',
  tabs: {
    collection: 'Sammlung',
    add: 'Hinzufügen',
    dice: 'Würfeln',
    settings: 'Einstellungen',
  },
  common: {
    back: 'Zurück',
    cancel: 'Abbrechen',
    save: 'Speichern',
    delete: 'Löschen',
    edit: 'Bearbeiten',
    done: 'Fertig',
    close: 'Schließen',
    ok: 'OK',
    rename: 'Umbenennen',
    move: 'Verschieben',
    add: 'Hinzufügen',
    none: 'Keine',
    reset: 'Zurücksetzen',
    loading: 'Lädt …',
  },
  update: {
    available: 'Eine neue Version ist verfügbar.',
    reload: 'Aktualisieren',
  },
  errors: {
    storage: 'Der Speicher konnte nicht geöffnet werden.',
    generic: 'Das hat nicht geklappt.',
  },
  settings: {
    title: 'Einstellungen',
    sectionCollection: 'Sammlung',
    categories: 'Kategorien',
    colors: 'Farben',
    sectionDisplay: 'Darstellung',
    imageBackground: 'Hintergrund der Bilder',
    imageBackgroundHint: 'Wird nur angezeigt, nie ins Bild eingebrannt.',
    custom: 'Eigene',
    sectionData: 'Daten',
    version: (v: string) => `Version ${v}`,
  },
  backgrounds: {
    black: 'Schwarz',
    anthracite: 'Anthrazit',
    grey: 'Grau',
    lightGrey: 'Hellgrau',
    white: 'Weiß',
    beige: 'Beige',
  },
  categories: {
    title: 'Kategorien',
    topLevel: 'Oberste Ebene',
    chooseThis: (name: string) => `„${name}“ wählen`,
    noChildren: 'Keine Unterkategorien.',
    add: 'Kategorie hinzufügen',
    addSub: 'Unterkategorie hinzufügen',
    newName: 'Name der Kategorie',
    renameTitle: 'Kategorie umbenennen',
    sort: 'Sortieren',
    itemCount: (n: number) => (n === 1 ? '1 Teil' : `${n} Teile`),
    childCount: (n: number) => (n === 1 ? '1 Unterkategorie' : `${n} Unterkategorien`),
    leafInfo: (n: number) =>
      n === 0
        ? 'Unterste Ebene – hier werden Teile einsortiert.'
        : `Unterste Ebene – hier liegen ${n === 1 ? '1 Teil' : `${n} Teile`}.`,
    itemsMoveOnAdd: (n: number, parent: string, child: string) =>
      `In „${parent}“ liegen ${n === 1 ? '1 Teil' : `${n} Teile`}. Teile liegen immer in der untersten Ebene – sie werden deshalb in die neue Unterkategorie „${child}“ verschoben.`,
    itemsMoveOnAddTitle: 'Teile verschieben?',
    moveTitle: (name: string) => `„${name}“ verschieben nach …`,
    moveItemsTargetTitle: 'Wohin mit den Teilen?',
    moveItemsTargetInfo: (n: number, target: string) =>
      `In „${target}“ liegen ${n === 1 ? '1 Teil' : `${n} Teile`}. Wähle, in welche Kategorie der untersten Ebene sie wandern.`,
    deleteTitle: (name: string) => `„${name}“ löschen?`,
    deleteEmpty: 'Die Kategorie ist leer.',
    deleteItemsInfo: (n: number) =>
      `Hier liegen ${n === 1 ? '1 Teil' : `${n} Teile`}. Teile werden nie gelöscht – wähle, wohin sie verschoben werden.`,
    deleteChildrenInfo: (children: number, items: number) =>
      `Die Kategorie hat ${children === 1 ? '1 Unterkategorie' : `${children} Unterkategorien`}` +
      (items ? ` mit ${items === 1 ? '1 Teil' : `${items} Teilen`}` : '') +
      '. Wähle, wohin die Unterkategorien verschoben werden.',
    chooseTarget: 'Ziel wählen',
    pickItemsTarget: 'Teile verschieben nach …',
    pickChildrenTarget: 'Unterkategorien verschieben nach …',
    confirmDeleteMoveItems: (n: number, target: string) =>
      `${n === 1 ? '1 Teil wird' : `${n} Teile werden`} nach „${target}“ verschoben, dann wird die Kategorie gelöscht.`,
    confirmDeleteMoveChildren: (target: string) =>
      `Die Unterkategorien werden nach „${target}“ verschoben, dann wird die Kategorie gelöscht.`,
    deleted: 'Kategorie gelöscht',
    moved: 'Kategorie verschoben',
    created: 'Kategorie angelegt',
  },
  colors: {
    title: 'Farben',
    add: 'Farbe hinzufügen',
    newTitle: 'Neue Farbe',
    editTitle: 'Farbe bearbeiten',
    name: 'Name',
    tone: 'Farbton',
    usage: (n: number) => (n === 0 ? 'nicht vergeben' : n === 1 ? '1 Teil' : `${n} Teile`),
    deleteTitle: (name: string) => `„${name}“ löschen?`,
    deleteUnused: 'Die Farbe ist bei keinem Teil vergeben.',
    deleteReplaceInfo: (n: number) =>
      `Die Farbe ist bei ${n === 1 ? '1 Teil' : `${n} Teilen`} vergeben. Wähle eine Ersatzfarbe.`,
    deleteReplaceOrNone: 'Sie ist nur als Sekundärfarbe vergeben. Wähle eine Ersatzfarbe oder „Keine“.',
    replacementTitle: 'Ersatzfarbe',
    lastColor: 'Die letzte Farbe kann nicht gelöscht werden.',
    deleted: 'Farbe gelöscht',
  },
  placeholder: {
    comingSoon: 'Dieser Bereich wird gerade gebaut.',
  },
};

export type Texts = typeof de;
