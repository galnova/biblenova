// Tests for the app's logic. Run from the project root: node --test web/tests
// Ported from the React Native app's Jest tests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BOOKS } from "../js/books.js";
import { parseGoTo, parseRef } from "../js/reference.js";
import { pickVOD, VOD_REFERENCES } from "../js/vod.js";

const bibleFile = (name) =>
  JSON.parse(readFileSync(new URL(`../bible/${name}.json`, import.meta.url), "utf8"));

// ---------- books ----------
test("66 books, 39 Old Testament, 1189 chapters, no duplicates", () => {
  assert.equal(BOOKS.length, 66);
  assert.equal(BOOKS[38].name, "Malachi");
  assert.equal(BOOKS[39].name, "Matthew");
  assert.equal(new Set(BOOKS.map((b) => b.name)).size, 66);
  assert.equal(BOOKS.reduce((n, b) => n + b.chapters, 0), 1189);
});

test("every book file exists and matches its chapter count", () => {
  for (const b of BOOKS) {
    const data = bibleFile(b.name);
    assert.equal(data.book, b.name);
    assert.equal(data.chapters.length, b.chapters, b.name);
    assert.equal(data.translation, "World English Bible");
  }
});

// ---------- parseRef ----------
test("parseRef parses references", () => {
  const cases = [
    ["John 3:16", { book: "John", chapter: 3, startVerse: 16, endVerse: 16 }],
    ["Psalm 23:1", { book: "Psalms", chapter: 23, startVerse: 1, endVerse: 1 }],
    ["1 John 1:9", { book: "1 John", chapter: 1, startVerse: 9, endVerse: 9 }],
    ["Philippians 4:6-7", { book: "Philippians", chapter: 4, startVerse: 6, endVerse: 7 }],
    ["1 Corinthians 13:4-7", { book: "1 Corinthians", chapter: 13, startVerse: 4, endVerse: 7 }],
    ["Song of Solomon 2:1", { book: "Song of Solomon", chapter: 2, startVerse: 1, endVerse: 1 }],
  ];
  for (const [input, expected] of cases) assert.deepEqual(parseRef(input), expected, input);
});

test("parseRef returns null for malformed input", () => {
  for (const input of ["", "John", "John 3", "John 3:", "John:16", "3:16", "John 3:16-", "John 3:abc", "John 3:16 extra", "John3:16"])
    assert.equal(parseRef(input), null, JSON.stringify(input));
});

// ---------- Go To search ----------
test("Go To: book names", () => {
  assert.deepEqual(parseGoTo("John"), { kind: "book", book: "John" });
  assert.deepEqual(parseGoTo("psalm"), { kind: "book", book: "Psalms" });
  assert.deepEqual(parseGoTo("Song of Songs"), { kind: "book", book: "Song of Solomon" });
  assert.deepEqual(parseGoTo("revelations"), { kind: "book", book: "Revelation" });
});

test("Go To: chapters and verses", () => {
  const ch = (book, chapter, verse) => ({ kind: "chapter", book, chapter, verse });
  assert.deepEqual(parseGoTo("John 3"), ch("John", 3, undefined));
  assert.deepEqual(parseGoTo("John 3:16"), ch("John", 3, 16));
  assert.deepEqual(parseGoTo("john 316"), ch("John", 3, 16));
  assert.deepEqual(parseGoTo("John316"), ch("John", 3, 16));
  assert.deepEqual(parseGoTo("Psalm 119"), ch("Psalms", 119, undefined)); // a real chapter, not 1:19
  assert.deepEqual(parseGoTo("1 Corinthians 13:4"), ch("1 Corinthians", 13, 4));
});

test("Go To: every book and its last chapter work", () => {
  for (const b of BOOKS) {
    assert.deepEqual(parseGoTo(b.name), { kind: "book", book: b.name });
    assert.equal(parseGoTo(`${b.name} ${b.chapters}`).chapter, b.chapters, b.name);
  }
});

test("Go To: empty input is ignored and bad input explains why", () => {
  assert.equal(parseGoTo("   "), null);
  assert.equal(parseGoTo("Jude 2").message, "Jude has 1 chapter.");
  assert.equal(parseGoTo("John 22").message, "John has 21 chapters.");
  assert.equal(parseGoTo("John 3:0").message, "Verse numbers start at 1.");
  assert.match(parseGoTo("Foo 1").message, /couldn't find the book "Foo"/);
  assert.equal(parseGoTo("3:16").kind, "error");
});

// ---------- Verse of the Day ----------
const noon = (y, m, d) => new Date(y, m, d, 12);

test("every Verse of the Day reference points to real verses, with no duplicates", () => {
  assert.equal(new Set(VOD_REFERENCES).size, VOD_REFERENCES.length);
  for (const ref of VOD_REFERENCES) {
    const p = parseRef(ref);
    assert.ok(p, ref);
    const verses = bibleFile(p.book).chapters[p.chapter - 1];
    assert.ok(verses, ref);
    for (let v = p.startVerse; v <= p.endVerse; v++)
      assert.ok(verses.some(([n]) => n === v), `${ref}: verse ${v}`);
  }
});

test("pickVOD changes every day, is stable within a day, and covers the list", () => {
  for (const year of [2024, 2025]) {
    for (let d = 0; d < 367; d++)
      assert.notEqual(pickVOD(noon(year, 0, 2 + d)), pickVOD(noon(year, 0, 1 + d)));
  }
  assert.equal(pickVOD(new Date(2025, 5, 15, 0, 1)), pickVOD(new Date(2025, 5, 15, 23, 59)));
  const seen = new Set();
  for (let d = 0; d < VOD_REFERENCES.length; d++) seen.add(pickVOD(noon(2025, 0, 1 + d)));
  assert.equal(seen.size, VOD_REFERENCES.length);
});

test("pickVOD changes at midnight across daylight saving changes", () => {
  // Uses fixed local dates; meaningful when TZ has DST (the npm script sets America/New_York).
  for (const [y, m, d] of [[2025, 2, 9], [2025, 10, 2]]) {
    assert.notEqual(pickVOD(new Date(y, m, d + 1, 0, 30)), pickVOD(new Date(y, m, d, 0, 30)));
    assert.equal(pickVOD(new Date(y, m, d + 1, 0, 30)), pickVOD(new Date(y, m, d + 1, 23, 30)));
  }
});
