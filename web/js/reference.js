// Parsing of what people type in the Go To box, and of saved references.
import { BOOKS } from "./books.js";

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

// Other names people type, mapped to normalized names in books.js.
const BOOK_SYNONYMS = {
  psalm: "psalms",
  songofsongs: "songofsolomon",
  canticles: "songofsolomon",
  revelations: "revelation",
};

/** Find a book by name, ignoring case, spaces and punctuation. */
export function findBook(raw) {
  const key = norm(raw);
  const target = BOOK_SYNONYMS[key] ?? key;
  return BOOKS.find((b) => norm(b.name) === target) ?? null;
}

const FORMAT_HINT = 'Try "John", "John 3", "John 3:16" or "John 316".';

/**
 * Parse the Go To box: "John", "John 3", "John 3:16", or "John 316".
 * Returns null for empty input, or one of:
 *   { kind: "book", book }  { kind: "chapter", book, chapter, verse? }  { kind: "error", message }
 */
export function parseGoTo(raw) {
  const text = raw.trim();
  if (!text) return null;

  const bookOnly = findBook(text);
  if (bookOnly) return { kind: "book", book: bookOnly.name };

  const m = text.match(/^([1-3]?\s*[A-Za-z][A-Za-z\s']*?)\s*(\d+)(?::(\d+))?$/);
  if (!m) return { kind: "error", message: FORMAT_HINT };

  const [, bookStr, numStr, verseStr] = m;
  const book = findBook(bookStr);
  if (!book) return { kind: "error", message: `I couldn't find the book "${bookStr.trim()}".` };

  let chapter = parseInt(numStr, 10);
  let verse = verseStr ? parseInt(verseStr, 10) : undefined;

  // "John 316": a number too big to be a chapter is chapter 3, verse 16.
  if (verse === undefined && numStr.length >= 3 && chapter > book.chapters) {
    chapter = parseInt(numStr.slice(0, -2), 10);
    verse = parseInt(numStr.slice(-2), 10);
  }

  if (!(chapter >= 1 && chapter <= book.chapters)) {
    const unit = book.chapters === 1 ? "chapter" : "chapters";
    return { kind: "error", message: `${book.name} has ${book.chapters} ${unit}.` };
  }
  if (verse !== undefined && verse < 1) {
    return { kind: "error", message: "Verse numbers start at 1." };
  }
  return { kind: "chapter", book: book.name, chapter, verse };
}

// Clean addresses: "Song of Solomon" -> /song-of-solomon. findBook() reads them back.
const slug = (name) => name.toLowerCase().replace(/\s+/g, "-");
export const bookHref = (book) => `/${slug(book)}`;
export const readHref = (book, chapter, verse) => `/${slug(book)}/${chapter}${verse ? `/${verse}` : ""}`;

/** Where a saved reference opens: "John 3:16" or a whole chapter like "John 3". */
export function journeyHref(ref) {
  const p = parseRef(ref);
  if (p) return readHref(p.book, p.chapter, p.startVerse);
  const m = ref.match(/^(.*)\s+(\d+)$/);
  const book = m && findBook(m[1]);
  return book ? readHref(book.name, m[2]) : "/books";
}

/** Previous and next chapter as [book, chapter] or null, crossing into neighbouring books. */
export function neighbours(bookName, chapter) {
  const i = BOOKS.findIndex((b) => b.name === bookName);
  const prev =
    chapter > 1 ? [bookName, chapter - 1] : i > 0 ? [BOOKS[i - 1].name, BOOKS[i - 1].chapters] : null;
  const next =
    chapter < BOOKS[i].chapters ? [bookName, chapter + 1] : i < BOOKS.length - 1 ? [BOOKS[i + 1].name, 1] : null;
  return { prev, next };
}

/** The clean path for an old "#/read/John/3/16" style link, or null if it isn't one. */
export function hashLinkPath(hash) {
  if (!hash.startsWith("#/")) return null;
  let p;
  try {
    p = hash.slice(2).split("/").filter(Boolean).map(decodeURIComponent);
  } catch {
    p = [];
  }
  const book = p[1] && findBook(p[1]);
  if (["books", "journey", "settings"].includes(p[0])) return `/${p[0]}`;
  if (p[0] === "book" && book) return bookHref(book.name) + (p[2] === "all" ? "/all" : "");
  if (p[0] === "read" && book) return p[2] ? readHref(book.name, p[2], p[3]) : bookHref(book.name);
  return "/";
}

/** Parse "Book C:V" or "Book C:V-W". Returns null if it doesn't match. */
export function parseRef(ref) {
  const m = ref.match(/^(.*?)\s+(\d+):(\d+)(?:-(\d+))?$/);
  if (!m) return null;
  const start = parseInt(m[3], 10);
  const book = findBook(m[1]);
  return {
    book: book ? book.name : m[1].trim(),
    chapter: parseInt(m[2], 10),
    startVerse: start,
    endVerse: m[4] ? parseInt(m[4], 10) : start,
  };
}
