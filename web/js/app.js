// BibleNova web app: a small path router and one render function per screen.
//   /                  Today (Verse of the Day)
//   /books             All books
//   /john              Chapters of a book (book names as lowercase-with-dashes)
//   /john/all          The whole book on one page
//   /john/3[/16]       A chapter, optionally jumping to a verse
//   /journey  /settings
import { BOOKS, OLD_TESTAMENT_COUNT } from "./books.js";
import { findBook, parseGoTo, parseRef } from "./reference.js";
import { pickVOD } from "./vod.js";
import { loadBook, loadChapter } from "./bible.js";
import * as store from "./store.js";

const view = document.getElementById("view");
const backBtn = document.getElementById("back");

// ---------- Helpers ----------
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const range = (ref) => ref.replace("-", "–");

// Clean addresses: "Song of Solomon" -> /song-of-solomon. findBook() reads them back.
const slug = (name) => name.toLowerCase().replace(/\s+/g, "-");
const bookHref = (book) => `/${slug(book)}`;
const readHref = (book, chapter, verse) => `/${slug(book)}/${chapter}${verse ? `/${verse}` : ""}`;

let toastTimer;
function toast(message) {
  const el = document.getElementById("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

/** Ask before a destructive action. Resolves to true if confirmed. */
function confirmAction(title, text, okLabel) {
  const dlg = document.getElementById("confirm");
  dlg.querySelector("#confirm-title").textContent = title;
  dlg.querySelector("#confirm-text").textContent = text;
  dlg.querySelector("#confirm-ok").textContent = okLabel;
  dlg.returnValue = "";
  dlg.showModal();
  return new Promise((resolve) =>
    dlg.addEventListener("close", () => resolve(dlg.returnValue === "ok"), { once: true })
  );
}

async function share(ref, text) {
  const body = `${ref}\n\n${text}\n\n(World English Bible)`;
  if (navigator.share) {
    try {
      await navigator.share({ title: ref, text: body });
    } catch {
      /* cancelled */
    }
    return;
  }
  try {
    await navigator.clipboard.writeText(body);
    toast(`Copied ${ref}`);
  } catch {
    toast("Couldn't share on this device");
  }
}

const STORAGE_MESSAGE = "Couldn't save. This device's storage is full or blocked";

/** Returns true if saved. */
function saveToJourney(ref, text) {
  try {
    store.saveJournalEntry({ ref, text });
  } catch {
    toast(STORAGE_MESSAGE);
    return false;
  }
  toast(`Saved ${range(ref)} to My Journey`);
  return true;
}

const ICON = {
  share: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`,
  close: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
  prev: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 19-7-7 7-7M19 12H5"/></svg>`,
  next: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7"/></svg>`,
};
const RIBBON = `<span class="ribbon" aria-hidden="true"></span>`;

const loading = () => `<p class="center muted" role="status">Loading…</p>`;
const loadError = (what) =>
  `<p class="center error" role="alert">Couldn't load ${esc(what)}. Refresh the page to try again.</p>`;

// ---------- Screens ----------
async function renderToday(isCurrent) {
  const ref = pickVOD();
  const p = parseRef(ref);
  const date = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  view.innerHTML = `<h1 class="visually-hidden">Today</h1>${loading()}`;

  let text;
  try {
    const verses = await loadChapter(p.book, p.chapter);
    text = verses
      .filter((v) => v.verse >= p.startVerse && v.verse <= p.endVerse)
      .map((v) => v.text.trim())
      .join(" ");
  } catch {
    if (isCurrent()) view.innerHTML = `<h1>Verse of the day</h1>${loadError("today's verse")}`;
    return;
  }
  if (!isCurrent()) return;

  view.innerHTML = `
    <h1 class="visually-hidden">Today</h1>
    <section class="today">
      <article class="page" aria-labelledby="vod-label">
        ${RIBBON}
        <p class="page-meta"><span id="vod-label">Verse of the day</span><span class="muted">${esc(date)}</span></p>
        <blockquote>${esc(text)}</blockquote>
        <p class="page-ref">${esc(range(ref))} <span class="muted">World English Bible</span></p>
      </article>
      <div class="btn-row">
        <a class="btn btn-primary" href="${readHref(p.book, p.chapter, p.startVerse)}">Read ${esc(p.book)} ${p.chapter}</a>
        <button class="btn" type="button" data-act="save">Save</button>
        <button class="btn" type="button" data-act="share">Share</button>
      </div>
      ${lastKept()}
    </section>`;
  view.querySelector('[data-act="save"]').onclick = () => saveToJourney(ref, text);
  view.querySelector('[data-act="share"]').onclick = () => share(range(ref), text);
}

/** The newest My Journey entry as a link, or nothing. */
function lastKept() {
  const [e] = store.loadJournal();
  if (!e) return "";
  return `<h2 class="section">Last kept</h2>
    <a class="last-kept" href="${journeyHref(e.ref)}"><strong>${esc(range(e.ref))}</strong><span>${esc(e.text)}</span></a>`;
}

/** Where a saved reference opens: "John 3:16" or a whole chapter like "John 3". */
function journeyHref(ref) {
  const p = parseRef(ref);
  if (p) return readHref(p.book, p.chapter, p.startVerse);
  const m = ref.match(/^(.*)\s+(\d+)$/);
  const book = m && findBook(m[1]);
  return book ? readHref(book.name, m[2]) : "/books";
}

function renderBooks() {
  const rows = (list) =>
    list
      .map(
        (b) => `<li><a href="${bookHref(b.name)}">${esc(b.name)}<span class="count">${b.chapters}<span class="visually-hidden"> ${b.chapters === 1 ? "chapter" : "chapters"}</span></span></a></li>`
      )
      .join("");
  view.innerHTML = `
    <h1>Bible</h1>
    <p class="sub">World English Bible, 66 books, on this device</p>
    <h2 class="section" id="ot">Old Testament</h2>
    <ul class="contents" aria-labelledby="ot">${rows(BOOKS.slice(0, OLD_TESTAMENT_COUNT))}</ul>
    <h2 class="section" id="nt">New Testament</h2>
    <ul class="contents" aria-labelledby="nt">${rows(BOOKS.slice(OLD_TESTAMENT_COUNT))}</ul>`;
}

function renderBook(book) {
  const nums = Array.from({ length: book.chapters }, (_, i) => i + 1);
  view.innerHTML = `
    <h1>${esc(book.name)}</h1>
    <p class="sub">${plural(book.chapters, "chapter")}</p>
    <h2 class="section visually-hidden" id="ch">Chapters</h2>
    <ul class="chapters" aria-labelledby="ch">
      ${nums.map((c) => `<li><a href="${readHref(book.name, c)}" aria-label="Chapter ${c}">${c}</a></li>`).join("")}
    </ul>
    <div class="btn-row"><a class="btn" href="${bookHref(book.name)}/all">Read the whole book</a></div>`;
}

async function renderWholeBook(book, isCurrent) {
  view.innerHTML = `<h1>${esc(book.name)}</h1>${loading()}`;
  let data;
  try {
    data = await loadBook(book.name);
  } catch {
    if (isCurrent()) view.innerHTML = `<h1>${esc(book.name)}</h1>${loadError(book.name)}`;
    return;
  }
  if (!isCurrent()) return;
  view.innerHTML = `
    <h1>${esc(book.name)}</h1>
    <p class="sub">${plural(book.chapters, "chapter")}, <a href="${bookHref(book.name)}">choose one</a></p>
    <div class="prose">
      ${data.chapters
        .map(
          (verses, i) => `
        <h2 class="book-chapter"><a href="${readHref(book.name, i + 1)}">Chapter ${i + 1}</a></h2>
        ${verses.map(([v, t]) => `<p><sup>${v}</sup>${esc(t)}</p>`).join("")}`
        )
        .join("")}
    </div>
    <p class="translation">${esc(data.translation)}</p>`;
}

/** Previous and next chapter, crossing into neighbouring books. */
function neighbours(bookName, chapter) {
  const i = BOOKS.findIndex((b) => b.name === bookName);
  const prev =
    chapter > 1 ? [bookName, chapter - 1] : i > 0 ? [BOOKS[i - 1].name, BOOKS[i - 1].chapters] : null;
  const next =
    chapter < BOOKS[i].chapters ? [bookName, chapter + 1] : i < BOOKS.length - 1 ? [BOOKS[i + 1].name, 1] : null;
  return { prev, next };
}

async function renderChapter(book, chapter, target, isCurrent) {
  const title = `${book.name} ${chapter}`;
  view.innerHTML = `<h1>${esc(title)}</h1>${loading()}`;
  let verses;
  try {
    verses = await loadChapter(book.name, chapter);
  } catch {
    if (isCurrent()) view.innerHTML = `<h1>${esc(title)}</h1>${loadError(title)}`;
    return;
  }
  if (!isCurrent()) return;

  const { prev, next } = neighbours(book.name, chapter);
  const targetMissing = target && !verses.some((v) => v.verse === target);
  const chapterText = verses.map((v) => v.text.trim()).join(" ");

  view.innerHTML = `
    <div class="opener">
      <h1 aria-label="${esc(title)}"><span class="book">${esc(book.name)}</span><span class="num">${chapter}</span></h1>
      <a href="${bookHref(book.name)}">All ${book.chapters} chapters</a>
    </div>
    ${targetMissing ? `<p class="error" role="status">${esc(title)} has no verse ${target}. Showing the whole chapter.</p>` : ""}
    <p class="hint" id="hint">Tap a verse to mark it, then tap another to mark a range</p>
    <a class="skip" href="#chapter-end">Skip to the end of the chapter</a>
    <ol class="verses" aria-describedby="hint">
      ${verses
        .map(
          (v) => `<li><button class="verse" type="button" data-v="${v.verse}" aria-pressed="false">
            <span class="vnum">${v.verse}</span><span>${esc(v.text)}</span></button></li>`
        )
        .join("")}
    </ol>
    <div class="btn-row">
      <button class="btn" type="button" data-act="save-chapter">Save chapter</button>
      <button class="btn" type="button" data-act="share-chapter">Share chapter</button>
    </div>
    <nav class="chapter-nav" id="chapter-end" tabindex="-1" aria-label="Chapters">
      ${prev ? `<a class="btn" href="${readHref(prev[0], prev[1])}">${ICON.prev}${esc(prev[0])} ${prev[1]}</a>` : "<span></span>"}
      ${next ? `<a class="btn" href="${readHref(next[0], next[1])}">${esc(next[0])} ${next[1]}${ICON.next}</a>` : "<span></span>"}
    </nav>
    <p class="translation">World English Bible</p>
    <div class="selbar" role="region" aria-label="Selected verses" hidden>
      <strong aria-live="polite"></strong>
      <button class="btn btn-primary" type="button" data-act="save">Save</button>
      <button class="btn" type="button" data-act="share">Share</button>
      <button class="icon-btn" type="button" data-act="clear" aria-label="Clear selection">${ICON.close}</button>
    </div>`;

  // Verse selection: the first tap starts it, later taps set the other end.
  let start = null;
  let end = null;
  const bar = view.querySelector(".selbar");
  const buttons = [...view.querySelectorAll(".verse")];

  const selection = () => {
    const lo = Math.min(start, end);
    const hi = Math.max(start, end);
    const picked = verses.filter((v) => v.verse >= lo && v.verse <= hi);
    const ref = `${book.name} ${chapter}:${lo}${hi > lo ? `-${hi}` : ""}`;
    const text =
      picked.length === 1
        ? picked[0].text.trim()
        : picked.map((v) => `(${v.verse}) ${v.text.trim()}`).join(" ");
    return { ref, text, lo, hi };
  };

  const update = () => {
    const has = start !== null;
    const { ref, lo, hi } = has ? selection() : {};
    buttons.forEach((b) => {
      const v = +b.dataset.v;
      const on = has && v >= lo && v <= hi;
      b.setAttribute("aria-pressed", String(on));
      // Position in the range, so CSS can outline it as one block.
      if (!on) delete b.dataset.sel;
      else b.dataset.sel = lo === hi ? "only" : v === lo ? "first" : v === hi ? "last" : "mid";
    });
    bar.hidden = !has;
    bar.querySelector("strong").textContent = has ? range(ref) : "";
  };

  // Roving focus: only one verse is in the Tab order; Up/Down/Home/End move between verses.
  const focusVerse = (i) => {
    const b = buttons[Math.max(0, Math.min(buttons.length - 1, i))];
    buttons.forEach((x) => (x.tabIndex = x === b ? 0 : -1));
    b.focus();
  };
  buttons.forEach((b, i) => (b.tabIndex = i === 0 ? 0 : -1));
  view.querySelector(".verses").onkeydown = (e) => {
    const i = buttons.indexOf(document.activeElement);
    if (i < 0) return;
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: buttons.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    focusVerse(to);
  };
  view.querySelector(".skip").onclick = (e) => {
    e.preventDefault();
    const navEl = view.querySelector("#chapter-end");
    navEl.scrollIntoView({ block: "center" });
    navEl.focus({ preventScroll: true });
  };

  view.querySelector(".verses").onclick = (e) => {
    const b = e.target.closest(".verse");
    if (!b) return;
    buttons.forEach((x) => (x.tabIndex = x === b ? 0 : -1));
    const v = +b.dataset.v;
    if (start === null) [start, end] = [v, v];
    else if (start === end && v === start) start = end = null;
    else end = v;
    update();
  };
  bar.querySelector('[data-act="clear"]').onclick = () => {
    start = end = null;
    update();
  };
  bar.querySelector('[data-act="save"]').onclick = () => {
    const { ref, text } = selection();
    if (!saveToJourney(ref, text)) return; // keep the selection so they can try again
    start = end = null;
    update();
  };
  bar.querySelector('[data-act="share"]').onclick = () => {
    const { ref, text } = selection();
    share(range(ref), text);
  };
  view.querySelector('[data-act="save-chapter"]').onclick = () => saveToJourney(title, chapterText);
  view.querySelector('[data-act="share-chapter"]').onclick = () => share(title, chapterText);

  if (target && !targetMissing) {
    start = end = target;
    update();
    const el = view.querySelector(`.verse[data-v="${target}"]`);
    el.classList.add("target");
    requestAnimationFrame(() => el.scrollIntoView({ block: "center" }));
  }
}

function renderJourney() {
  const entries = store.loadJournal();
  if (!entries.length) {
    view.innerHTML = `
      <h1>My Journey</h1>
      <p class="sub">Passages you keep, newest first</p>
      <div class="empty">
        <p>Nothing kept yet. Open a chapter, tap a verse, then tap Save. To keep several verses, tap the first, then the last.</p>
        <a class="btn btn-primary" href="/books">Open the Bible</a>
      </div>`;
    return;
  }
  view.innerHTML = `
    <h1>My Journey</h1>
    <p class="sub">${plural(entries.length, "saved passage")}</p>
    <ul class="entries">
      ${entries
        .map(
          (e) => `
        <li class="entry" data-id="${esc(e.id)}">
          ${RIBBON}
          <div class="entry-head">
            <a href="${journeyHref(e.ref)}">${esc(range(e.ref))}</a>
            <button class="icon-btn" type="button" data-act="share" aria-label="Share ${esc(e.ref)}">${ICON.share}</button>
            <button class="icon-btn" type="button" data-act="remove" aria-label="Remove ${esc(e.ref)}">${ICON.trash}</button>
          </div>
          <p class="${e.text.length > 280 ? "clamp" : ""}" id="t-${esc(e.id)}">${esc(e.text)}</p>
          <div class="entry-foot">
            <span class="muted">Saved ${esc(new Date(e.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }))}</span>
            ${
              e.text.length > 280
                ? `<button class="link-btn" type="button" data-act="more" aria-expanded="false" aria-controls="t-${esc(e.id)}">Show more</button>`
                : ""
            }
          </div>
        </li>`
        )
        .join("")}
    </ul>`;

  view.querySelector(".entries").onclick = async (ev) => {
    const btn = ev.target.closest("button[data-act]");
    if (!btn) return;
    const li = btn.closest(".entry");
    const entry = entries.find((x) => x.id === li.dataset.id);
    if (btn.dataset.act === "share") share(range(entry.ref), entry.text);
    if (btn.dataset.act === "more") {
      const open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open));
      btn.textContent = open ? "Show less" : "Show more";
      li.querySelector("p").classList.toggle("clamp", !open);
    }
    if (btn.dataset.act === "remove") {
      const ok = await confirmAction("Remove from My Journey?", `${range(entry.ref)} will be removed. You can't undo this.`, "Remove");
      if (!ok) return;
      try {
        store.removeJournalEntry(entry.id);
      } catch {
        toast(STORAGE_MESSAGE);
        return;
      }
      toast(`Removed ${range(entry.ref)}`);
      renderJourney();
    }
  };
}

function renderSettings() {
  const theme = store.getThemeSetting(); // null = follow the device
  const count = store.loadJournal().length;
  const opt = (value, label) =>
    `<button type="button" data-theme="${value}" aria-pressed="${String((theme || "system") === value)}">${label}</button>`;
  view.innerHTML = `
    <h1>Settings</h1>
    <h2 class="label" id="appearance">Appearance</h2>
    <div class="group">
      <div class="row">
        <span id="theme-label">Theme</span>
        <div class="segmented" role="group" aria-labelledby="theme-label">
          ${opt("system", "Auto")}${opt("light", "Light")}${opt("dark", "Dark")}
        </div>
      </div>
    </div>
    <h2 class="label">My Journey</h2>
    <div class="group">
      <button class="row" type="button" data-act="clear" ${count ? "" : "disabled"}>
        <span>Clear My Journey<small>${count ? plural(count, "saved passage") : "Nothing saved"}</small></span>
        <span class="error">${count ? "Clear" : ""}</span>
      </button>
    </div>
    <h2 class="label">About</h2>
    <div class="group">
      <div class="row"><span>Translation</span><span class="muted">World English Bible (public domain)</span></div>
      <div class="row"><span>Works offline</span><span class="muted">Yes, after the first visit</span></div>
      <div class="row"><span>Version</span><span class="muted">2.0 (web)</span></div>
    </div>`;

  view.querySelector(".segmented").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const value = b.dataset.theme === "system" ? null : b.dataset.theme;
    store.setThemeSetting(value);
    if (value) document.documentElement.dataset.theme = value;
    else delete document.documentElement.dataset.theme;
    syncThemeColor();
    renderSettings();
    view.querySelector(`[data-theme="${b.dataset.theme}"]`).focus();
  };
  view.querySelector('[data-act="clear"]').onclick = async () => {
    const ok = await confirmAction(
      "Clear My Journey?",
      `All ${plural(count, "saved passage")} will be deleted. You can't undo this.`,
      "Clear all"
    );
    if (!ok) return;
    try {
      store.clearJournal();
    } catch {
      toast(STORAGE_MESSAGE);
      return;
    }
    toast("My Journey cleared");
    renderSettings();
  };
}

function renderNotFound() {
  view.innerHTML = `<h1>Page not found</h1><p class="sub">That page doesn't exist.</p>
    <a class="btn btn-primary" href="/">Go to Today</a>`;
}

// ---------- Router ----------
const NOT_FOUND = { tab: null, parent: "/", render: renderNotFound };

function parseRoute() {
  let parts;
  try {
    parts = location.pathname.split("/").filter(Boolean).map(decodeURIComponent);
  } catch {
    return NOT_FOUND;
  }
  const [first, b, c, extra] = parts;
  if (!first) return { tab: "today", parent: null, render: renderToday };
  if (parts.length === 1 && first === "books") return { tab: "bible", parent: null, render: renderBooks };
  if (parts.length === 1 && first === "journey") return { tab: "journey", parent: null, render: renderJourney };
  if (parts.length === 1 && first === "settings") return { tab: "settings", parent: null, render: renderSettings };

  const book = findBook(first);
  if (!book || extra !== undefined) return NOT_FOUND;
  if (b === undefined) return { tab: "bible", parent: "/books", render: () => renderBook(book) };
  if (b === "all" && c === undefined)
    return { tab: "bible", parent: bookHref(book.name), render: (cur) => renderWholeBook(book, cur) };

  const chapter = /^\d+$/.test(b) ? +b : NaN;
  const verse = c === undefined ? null : /^\d+$/.test(c) ? +c : NaN;
  if (chapter >= 1 && chapter <= book.chapters && !Number.isNaN(verse)) {
    return { tab: "bible", parent: bookHref(book.name), render: (cur) => renderChapter(book, chapter, verse, cur) };
  }
  return NOT_FOUND;
}

/** Old "#/read/John/3/16" style links (from before clean addresses) still work. */
function upgradeHashLink() {
  if (!location.hash.startsWith("#/")) return;
  let p;
  try {
    p = location.hash.slice(2).split("/").filter(Boolean).map(decodeURIComponent);
  } catch {
    p = [];
  }
  const book = p[1] && findBook(p[1]);
  let path = "/";
  if (["books", "journey", "settings"].includes(p[0])) path = `/${p[0]}`;
  else if (p[0] === "book" && book) path = bookHref(book.name) + (p[2] === "all" ? "/all" : "");
  else if (p[0] === "read" && book) path = readHref(book.name, p[2], p[3]);
  history.replaceState(null, "", path);
}

/** Go to an in-app address. Remembers where you were scrolled, for Back. */
function navigate(path) {
  history.replaceState({ y: scrollY }, "");
  history.pushState(null, "", path);
  route();
}

// Same-origin links are handled here instead of reloading the page.
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href]");
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return;
  const url = new URL(a.href);
  if (url.origin !== location.origin || url.hash) return;
  e.preventDefault();
  if (url.pathname !== location.pathname) navigate(url.pathname);
});

let routeId = 0;
let firstRender = true;
let currentParent = null;

async function route() {
  const id = ++routeId;
  const r = parseRoute();
  currentParent = r.parent;
  backBtn.hidden = !r.parent;
  document.querySelectorAll(".tabs a").forEach((a) => {
    if (a.dataset.tab === r.tab) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  const restoreY = history.state?.y;
  window.scrollTo(0, 0);
  view.classList.remove("enter");
  await r.render(() => id === routeId);
  if (id === routeId && restoreY !== undefined) {
    window.scrollTo(0, restoreY); // coming Back: return to where you were
  } else if (id === routeId) {
    void view.offsetWidth; // restart the entrance animation
    view.classList.add("enter");
  }
  if (id !== routeId) return;

  const h1 = view.querySelector("h1");
  if (h1) document.title = h1.textContent.trim() === "Today" ? "BibleNova" : `${h1.textContent.trim()} · BibleNova`;
  // Move focus to the new page for screen readers (not on first load).
  if (!firstRender && h1 && !view.querySelector(".verse.target")) {
    h1.tabIndex = -1;
    h1.focus({ preventScroll: true });
  }
  firstRender = false;
}

backBtn.onclick = () => {
  if (currentParent) navigate(currentParent);
};

const gotoInput = document.getElementById("goto-input");
const gotoError = document.getElementById("goto-error");
function setGotoError(message) {
  gotoError.textContent = message || "";
  gotoError.hidden = !message;
  if (message) gotoInput.setAttribute("aria-invalid", "true");
  else gotoInput.removeAttribute("aria-invalid");
}
gotoInput.addEventListener("input", () => setGotoError(null));

document.getElementById("goto").onsubmit = (e) => {
  e.preventDefault();
  const input = gotoInput;
  const result = parseGoTo(input.value);
  if (!result) return;
  if (result.kind === "error") {
    setGotoError(result.message);
    return;
  }
  setGotoError(null);
  navigate(result.kind === "book" ? bookHref(result.book) : readHref(result.book, result.chapter, result.verse));
  input.value = "";
  input.blur();
};

/** Match the browser and status bar colour to the page, whichever theme is showing. */
function syncThemeColor() {
  const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  document.querySelector('meta[name="theme-color"]').content = bg;
}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", syncThemeColor);
syncThemeColor();

history.scrollRestoration = "manual";
window.addEventListener("popstate", route);
upgradeHashLink();
route();

// Offline support. Skipped on plain http (other than localhost), where browsers don't allow it.
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  navigator.serviceWorker.register("sw.js");
}
