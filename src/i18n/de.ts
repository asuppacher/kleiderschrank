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
  placeholder: {
    comingSoon: 'Dieser Bereich wird gerade gebaut.',
  },
};

export type Texts = typeof de;
