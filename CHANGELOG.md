# Changelog

## [2.0.0] - Unreleased

### Changed
- Rebuilt as a web app (plain HTML, CSS and JavaScript) that installs on a phone and works offline.
  Replaces the React Native app: no Android Studio, Gradle or npm packages needed to run or test it.
- Bottom tabs (Today, Bible, Journey, Settings) replace the slide-out menu and footer buttons.
- Tap a verse to select it, then tap another to select a range (no long-press).
- The whole World English Bible is bundled; bible-api.com is no longer used.

### Added
- Previous and next chapter buttons, continuing into the next book.
- Theme setting: Auto (follows the device), Light or Dark.

### Changed (design)
- New look from a printed Bible: warm paper, wine (leather binding) buttons, a wine ribbon marking what
  you keep or select, and gilt for the drop cap and page edge. Type is Cormorant Garamond for titles,
  EB Garamond for scripture and Source Sans 3 for the interface, bundled for offline use.
- Clean addresses like /john/3/16 instead of #/read/John/3/16. Old links still work.
- The Bible tab is a contents page; chapters open with a large printed chapter number.

### Fixed
- Verse of the Day changed at 1 a.m. instead of midnight after the clocks went forward.
- Accessibility: one Tab stop for a chapter's verses (arrow keys move between them), a skip link to the
  chapter navigation, Go To errors shown under the field, 44px theme buttons with a clear selected state.
- Saving now says so when the device's storage is full or blocked, instead of failing silently.
- A malformed link shows "Page not found" instead of breaking navigation.
- No sticky hover highlights on phones; the toast no longer covers the selection bar; the browser bar
  color follows the theme chosen in Settings.

## [1.0.0] - Unreleased

### Added
- Verse of the Day home screen with daily rotating verse
- Full Bible browser: all 66 books → chapter picker → verse reader
- Read Whole Book mode — streams all chapters of a book sequentially
- My Journey — local saved-verse journal (AsyncStorage)
- Multi-verse selection via long-press + tap-to-extend with Save/Share toolbar
- Quick navigation search bar (supports "John", "John 3", "John 3:16", "John316")
- Settings screen with Clear My Journey and app info
- Offline mode — bundle all 1,189 World English Bible (WEB) chapters locally via `npm run bible:fetch`
- Slide-out hamburger menu on all screens
