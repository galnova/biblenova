# BibleNova

A Bible reading app that works offline: Verse of the Day, the full World English
Bible, and My Journey, a journal of saved verses. It is a plain web app (HTML, CSS
and JavaScript, no framework and no build step) that installs like an app on a phone.

## Run it

Needs Node.js 18 or later. There is nothing to install.

1. In a terminal, from the project folder:
   ```
   npm start
   ```
   (`npm run dev` and `node web/serve.mjs` do the same thing. `npx serve web` also works,
   on port 3000, without opening the browser.)
2. Your browser opens at http://localhost:8080. If the server is already running in
   another terminal, it uses the next free port (8081, 8082…) and says so.
3. Edit a file, save, and refresh the page to see the change.
4. Press `Ctrl+C` in the terminal to stop the server.

**On your phone:** connect it to the same Wi-Fi and open the "On a phone" address the
server prints, for example `http://192.168.1.20:8080`. If it doesn't load, allow Node.js
through Windows Firewall on private networks.

**Phone size on the computer:** press `F12`, then `Ctrl+Shift+M` to switch to a phone
screen. Offline mode and "Install app" only work on `localhost` or a real HTTPS site.

## Test it

```
npm test
```

This checks the book list and Bible files, the Go To search, reference parsing and the
Verse of the Day. All tests should pass before you commit.

## Save your work with git

From the project folder:

```
git status                         # see what changed
git add -A                         # stage everything, including deleted files
git commit -m "Describe the change"
git push                           # upload to GitHub
```

On a new branch, the first push is `git push -u origin <branch-name>`. To get changes
into `main`, open a pull request on GitHub.

## Layout

| Path | What it is |
|---|---|
| `web/index.html`, `web/app.css` | The page and all styles (light and dark theme colors at the top) |
| `web/js/app.js` | Router and every screen |
| `web/js/reference.js` | Go To search and reference parsing |
| `web/js/vod.js` | Verse of the Day list |
| `web/js/store.js` | My Journey and theme, saved in the browser |
| `web/js/bible.js` | Loads Bible books |
| `web/bible/` | The World English Bible, one file per book, plus `index.json` |
| `web/sw.js` | Offline support: saves the app and all books on first visit |
| `web/manifest.webmanifest`, `web/icons/` | Install name and icons |
| `assets/icon/` | Icon artwork (source) |

## Bible text

The World English Bible (WEB) is public domain. Never edit the files in `web/bible/` by hand.
If they ever change, bump `VERSION` in `web/sw.js` so installed copies download them again.

## Publishing

1. Host the `web/` folder at the root of an HTTPS static host (Netlify or Cloudflare Pages are
   easiest). Pages have clean addresses like `/john/3`, so the host must serve `index.html` for
   them: `web/_redirects` already does that on Netlify and Cloudflare Pages. Offline support and
   installing need HTTPS.
2. For Google Play, wrap the hosted site as a Trusted Web Activity with
   [Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap) or [PWABuilder](https://www.pwabuilder.com),
   then upload the generated app bundle. Keep the signing key safe and out of git.
