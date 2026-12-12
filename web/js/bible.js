// Loads Bible books from web/bible/<Book>.json (World English Bible).
// Each file: { book, translation, chapters: [[[verse, text], ...], ...] }.
const cache = new Map();

/** Load a whole book. Resolves to the parsed file; rejects if it can't load. */
export function loadBook(name) {
  if (!cache.has(name)) {
    const p = fetch(`bible/${encodeURIComponent(name)}.json`).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    });
    p.catch(() => cache.delete(name)); // allow a retry after a failure
    cache.set(name, p);
  }
  return cache.get(name);
}

/** Verses of one chapter as [{ verse, text }], or null if it doesn't exist. */
export async function loadChapter(name, chapter) {
  const book = await loadBook(name);
  const verses = book.chapters[chapter - 1];
  return verses ? verses.map(([verse, text]) => ({ verse, text })) : null;
}
