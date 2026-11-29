'use strict'
// The web app's sign-in between its page and main (0.2.6 · 0.2.11 — main.js, preload.js pglDesktop.session, the web app's
// src/sessionStore.js): kept by main in desktop-settings.json, sealed with safeStorage per origin (settings.webSession), not in the page's
// localStorage. Only pages allowed(e) says are the chosen server's own, in the main window's top frame (main.js). {sealed: false}: it
// cannot be sealed here (settings.canSealWeb) — the page keeps it itself, as a browser does. kept: the app has kept this origin's sign-in
// before — a copy in the page's storage is then not taken.
//
// Synchronous messages (sendSync), as the page's API is: the web app reads pglDesktop.session as its module loads (served by the server,
// whatever its version) and a page cannot wait for an invoke there. The keychain is never read in them (0.2.11):
//   get    answers from memory — settings.openSealed opened what is kept once, at the start, before the window
//   set    answers once the value is sealed (safeStorage's asynchronous API) and on the disk — true still means kept
//   clear  answers once it is gone from the disk
// A reply that waits is sent when it is ready: e.returnValue set later (Electron sends a sync message's reply when returnValue is set;
// the page waits meanwhile, as it did while main sealed with the synchronous API).
function sessionIpc({ ipcMain, settings, allowed, originOf }) {
  const call = (e, fn) => {
    const answer = (v) => { try { e.returnValue = v } catch { /* the page has gone */ } }
    let out = null
    try { const o = allowed(e) ? originOf(e) : null; out = o ? fn(o) : null } catch { out = null }
    if (typeof out?.then === 'function') out.then(answer, () => answer(null))
    else answer(out)
  }
  ipcMain.on('pgl:session:get', (e) => call(e, (o) => (settings.canSealWeb() ? { sealed: true, value: settings.webSession(o), kept: settings.webSessionKept(o) } : { sealed: false })))
  ipcMain.on('pgl:session:set', (e, v) => call(e, (o) => (typeof v === 'string' ? settings.setWebSession(o, v) : false)))
  ipcMain.on('pgl:session:clear', (e) => call(e, (o) => settings.forgetWebSession(o)))
}

module.exports = { sessionIpc }
