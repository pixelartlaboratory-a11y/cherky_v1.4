# cherky as an Android app (APK)

The app is a single HTML page. Everything it needs — the Inter and Estedad fonts, the styles, the icons, the board engine — is inside
`dist/index.html` (about 670 kB, one file, no network requests at all). Wrapping that page in an Android app is a matter of putting it
behind a WebView and giving the WebView two things a plain WebView does not have: **a folder picker** and **a share sheet**.

---

## 1. What the app already does for you

| | |
|---|---|
| **First start** | The "Link a folder on your device" page comes up before the board (it is remembered, so it appears once; it returns from *Settings → Manage folders*). "Skip for now" is there for someone who does not want a folder. |
| **One board = one file** | Each board is one `.md` file in the linked folder, named after the board's title. |
| **Every change is saved into that same file** | Title, cards, colours, links, group names, the view — the file is rewritten in place 600 ms after each change. A rename moves that one file to its new name (where the folder can rename); where it cannot, the file keeps its name and the new title goes inside it. A board is never written twice. |
| **Nothing foreign is touched** | Only files cherky wrote are rewritten. A plain Markdown note in the folder is loaded as a board if it carries cherky's marks, but is never overwritten. |
| **Sharing (left panel, the archive)** | Select boards → Send → the `.md` files go out as file attachments: the device's share sheet (mail, Telegram, WhatsApp, …). |
| **Offline** | No server, no analytics, no CDN, no external fonts. The mail / Telegram links only open those apps when they are tapped. |
| **Android back button** | The top-most screen closes first (folder page → archive → settings), and only when nothing is open does the app leave. |
| **Phone screen** | `viewport-fit=cover` + safe-area insets; no pull-to-refresh, no rubber-band, no tap flash. |

---

## 2. The one gap: a WebView has no folder picker

`window.showDirectoryPicker()` (the File System Access API) exists in Chrome on a computer and on a phone's Chrome, but **not inside an
Android WebView**. Without help, an APK could not link a folder.

So the app looks for a small object on the page:

```js
window.CherkyFS = { … }        // or Capacitor.Plugins.CherkyFS
```

The whole contract (`src/lib/nativeFS.ts`) — every method returns a plain object and never throws:

```ts
pickFolder()                    → { ok: true, token, name } | { ok: false, reason: "cancelled" | "denied" | "error" }
openFolder(token)               → { ok: true, name }          | { ok: false, reason }
list(token)                     → { ok: true, files: [{ name, text }] } | { ok: false }
write(token, name, text)        → { ok: true } | { ok: false, reason }   // create or overwrite — always the same file
rename(token, from, to)         → { ok: true } | { ok: false }           // optional, recommended
remove(token, name)             → { ok: true } | { ok: false }           // optional — only ever used on a file we renamed
share(files)                    → { ok: true } | { ok: false }           // optional — Android's share sheet, with the .md files
```

`token` is whatever identifies the folder across launches — normally the URI you got from
`ACTION_OPEN_DOCUMENT_TREE` after `takePersistableUriPermission`. The app keeps it in its own storage and calls `openFolder` on every start.

### Sketch of the implementation (inside your Android project)

```ts
// assets/bridge.js — loaded by your Capacitor/Cordova plugin before the page runs
window.CherkyFS = {
  pickFolder: async () => {
    const uri = await Android.openFolderTree();              // ACTION_OPEN_DOCUMENT_TREE
    if (!uri) return { ok: false, reason: "cancelled" };
    await Android.takePersistablePermission(uri);
    return { ok: true, token: uri, name: await Android.folderName(uri) };
  },
  openFolder: async (token) => {
    const ok = await Android.hasPersistablePermission(token);
    return ok ? { ok: true, name: await Android.folderName(token) } : { ok: false, reason: "denied" };
  },
  list:   async (token) => ({ ok: true, files: await Android.listMarkdown(token) }),
  write:  async (token, name, text) => ({ ok: await Android.writeText(token, name, text) }),
  rename: async (token, from, to) => ({ ok: await Android.rename(token, from, to) }),
  remove: async (token, name) => ({ ok: await Android.delete(token, name) }),
  share:  async (files) => ({ ok: await Android.shareText(files) }),   // ACTION_SEND with text/markdown
};
```

`Android.*` are your own methods over `DocumentsContract` / `ContentResolver` (`createDocument`, `renameDocument`, `deleteDocument`,
`openFileDescriptor` + read/write with `ParcelFileDescriptor`).

**Without the bridge the app still runs**, entirely: boards live in the app's own storage, files go out through the share sheet, and the
folder page says a folder cannot be linked. With the bridge, nothing in the app changes except that the folder page works.

---

## 3. Wrapping it (Capacitor, the shortest path)

```bash
npm i -D @capacitor/cli
npx cap init cherky com.pixelartlaboratory.cherky --web-dir www
mkdir -p www && cp dist/index.html www/index.html     # the whole app is that one file
npx cap add android
npx cap sync
npx cap open android                                  # Android Studio → Build → Build APK(s)
```

Two settings that matter:

* **Serve over `https://localhost`** — Capacitor's default. The page must be a *secure context* or IndexedDB (the folder link) and the
  microphone are refused. `file://` works for IndexedDB in modern WebView, but `https://localhost` is the safe choice.
* **Do not add `INTERNET` to `AndroidManifest.xml`.** The app is offline; the only permissions you need are the storage ones behind your
  folder bridge (`SAF` needs no manifest permission at all) and — only if you enable dictation — `RECORD_AUDIO`.

If you prefer Cordova: the same page, the same bridge, `cordova plugin add …` for your folder plugin, `document.addEventListener("backbutton", …)`
is already handled by the app.

---

## 4. Checklist before you ship the APK

- [ ] `dist/index.html` is the only asset (open it with the network off — everything must look right).
- [ ] `window.CherkyFS` is installed **before** the page runs, or the folder page says a folder cannot be linked.
- [ ] `pickFolder` / `openFolder` round-trip: link a folder, kill the app, start it again → the folder is still linked and the boards are there.
- [ ] Change a card → the `.md` file in the folder changes; rename the board → still exactly one file, under the new name.
- [ ] Share from the archive → the Android share sheet shows `.md` attachments.
- [ ] Back button: folder page → archive → settings → exit.
- [ ] Dictation: a WebView has no `SpeechRecognition`, so the microphone button reports that it cannot start. If you want dictation in the
      APK, run Android's `SpeechRecognizer` behind the same bridge (optional — everything else works without it).
- [ ] Downloads: if you ship **without** the `share` method, set `WebView.setDownloadListener` so the fallback download lands in the
      device's Downloads folder.
