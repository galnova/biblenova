// Everything saved on the device: My Journey entries and the theme.
const JOURNAL_KEY = "journal_v1";
const THEME_KEY = "theme";

export function loadJournal() {
  try {
    const list = JSON.parse(localStorage.getItem(JOURNAL_KEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

// Throws StorageError if the device won't store it (storage full, or blocked
// in some private browsing modes). Callers show a message instead of failing silently.
export class StorageError extends Error {}

function write(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    throw new StorageError("This device didn't allow saving");
  }
}

function saveJournal(list) {
  write(JOURNAL_KEY, JSON.stringify(list));
}

/** Save { ref, text }; an identical entry is not saved twice. Newest first. */
export function saveJournalEntry({ ref, text }) {
  const list = loadJournal();
  const existing = list.find((e) => e.ref === ref && e.text === text);
  if (existing) return existing;
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ref,
    text,
    createdAt: Date.now(),
  };
  saveJournal([entry, ...list]);
  return entry;
}

export function removeJournalEntry(id) {
  saveJournal(loadJournal().filter((e) => e.id !== id));
}

export function clearJournal() {
  write(JOURNAL_KEY, null);
}

/** "dark", "light", or null to follow the device setting. */
export function getThemeSetting() {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch {
    return null;
  }
}

/** Remembering the theme is a nicety: if storage is blocked, it just won't persist. */
export function setThemeSetting(value) {
  try {
    write(THEME_KEY, value || null);
  } catch {
    /* not remembered */
  }
}
