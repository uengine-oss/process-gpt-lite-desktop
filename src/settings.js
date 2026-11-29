'use strict'
// What the app remembers, in <userData>/desktop-settings.json:
//   server       — the Lite server's base address (https://acme.process-gpt.io/lite, http://localhost:18080)
//   recent       — servers used before (setup page list), newest first
//   authOrigins  — the server's Supabase sign-in origin(s) (server.js authOriginsOf): every one it has named, added to on every start
//   authSeen     — { [server]: [origin…] }: the sign-in origins each server has named (authOrigins is the chosen server's)
//   appOrigins · appSeen — the same for the server's own addresses by its own account (server.js appOriginsOf — 0.2.6: the agent browser
//                  keeps off them too)
//   gate         — { user, pass } basic-auth pair for a server published behind one; pass encrypted with the
//                  OS keychain (safeStorage — its asynchronous API, opened once a start: openSealed) when it is available
//   window       — { x, y, width, height, maximized }
//   lang         — 'ko' | 'en': the web app's language last seen (menu labels)
//   runner       — { [server]: {token, enc, deviceId, userId, userName} }: this computer's device token for the local CLI agents of the
//                  person signed in on that server (runner/, design docs/local-agents/design.md); the token encrypted like the gate's
//   runnerPrefs  — {enabled, ask, finishMinutes, browser, permission}: local runs on or off, asking before each run, and how long a step waits after its CLI's
//                  turn ended for the people on the instance before it ends by itself (runner/settle.js — default 5); permission: how the
//                  interactive CLI asks before it acts — 'auto' (its auto mode where the installed CLI has it — the default, 0.2.12) · 'edits'
//                  (edits in the work folder without asking — every session before 0.2.12) · 'ask' (runner/clis.js permissionArgs)
//   runnerOptOut — { [server]: [userId…] }: people who disconnected this computer here (it is not paired again by itself)
//   folders      — { [server]: [{folderId, userId, path, label, include, exclude, sourceId, branch, state, why, paths, head, taken, files, bytes,
//                  lastPushedAt, boundAt}] }: the folders of this computer kept as Lite folders (챔피언 폴더 — runner/sync.js), per server and
//                  person. The picked folder's path is kept here only (the server and the page know its label — the folder's name)
//   seats        — { [server]: [{variationId, userId, folderId, folderName, title, branch, dir, epoch, head, pushedAt, autoSave, state, why, dirty,
//                  ahead, branchOk, flagged, person}] }: the variations' working copies this computer holds (작업본 — runner/seats.js), per
//                  server and person. The working copy's path (dir — always under the app's data folder) is kept here only
//   webSession   — { [origin]: {v, enc: true} }: the web app's sign-in on that server's origin (0.2.6 — the page's src/sessionStore.js, its
//                  session tokens), sealed with the OS keychain; kept here only when it can be sealed (canSealWeb) — otherwise the page keeps
//                  it in its own storage, as a browser does
//   webSessionKept — [origin…]: origins whose sign-in has been kept here (stays after a sign-out: the page's storage is not read again)
const fs = require('node:fs')
const path = require('node:path')

let file = ''
let data = {}
let safe = null

// → the settings read (the values sealed in them open once openSealed() has run)
function init(dir, safeStorage) {
  file = path.join(dir, 'desktop-settings.json')
  safe = safeStorage || null
  usable = false
  opened.clear()
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')) || {} } catch { data = {} }
  if (typeof data !== 'object' || Array.isArray(data)) data = {}
  return data
}

// → whether it is on the disk now
function save() {
  if (!file) return false
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    const tmp = `${file}.tmp`
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), { mode: 0o600 })
    fs.renameSync(tmp, file)
    return true
  } catch (e) { console.warn('[settings]', e.message); return false }
}

const get = () => data
function set(patch) { data = { ...data, ...patch }; save(); return data }
// the same, only when it reaches the disk (→ true); otherwise nothing changes (→ false)
function setSaved(patch) {
  const was = data
  data = { ...data, ...patch }
  if (save()) return true
  data = was
  return false
}

// A server's sign-in origins (and its own addresses): every one it has named is kept (a server just started may name none yet) — at
// most 10 a server
const MAX_AUTH_ORIGINS = 10
function seen(key, server, origins = []) {
  const had = ((data[key] || {})[server] || []).filter((o) => typeof o === 'string')
  return [...new Set([...had, ...(Array.isArray(origins) ? origins : []).filter((o) => typeof o === 'string' && o)])].slice(-MAX_AUTH_ORIGINS)
}
function noteAuthOrigins(server, origins = [], appOrigins = []) {
  if (!server) return data
  const here = data.server === server
  const auth = seen('authSeen', server, here ? [...(data.authOrigins || []), ...origins] : origins)
  const app = seen('appSeen', server, here ? [...(data.appOrigins || []), ...appOrigins] : appOrigins)
  return set({ authSeen: { ...(data.authSeen || {}), [server]: auth }, appSeen: { ...(data.appSeen || {}), [server]: app }, ...(here ? { authOrigins: auth, appOrigins: app } : {}) })
}
function useServer(server, authOrigins = [], appOrigins = []) {
  const recent = [server, ...(data.recent || []).filter((s) => s !== server)].slice(0, 6)
  const auth = seen('authSeen', server, authOrigins), app = seen('appSeen', server, appOrigins)
  return set({ server, recent, authOrigins: auth, appOrigins: app, authSeen: { ...(data.authSeen || {}), [server]: auth }, appSeen: { ...(data.appSeen || {}), [server]: app } })
}

// ---------- the keychain (safeStorage) — its asynchronous API only (0.2.11) ----------
// safeStorage's asynchronous API and the disk's cookies (fuse EnableCookieEncryption) share Chromium's os_crypt_async key: one read of
// the keychain a start (macOS: the item 「Process GPT Lite Safe Storage」 — docs/DEVELOPER-NOTES.ko.md 「macOS 키체인 확인 창」). The
// synchronous API (isEncryptionAvailable · encryptString · decryptString — deprecated in Electron 45, gone in 46) read it once more and
// is never called here. openSealed() — once a start, at app ready, before the window (main.js start) — asks for the key and opens every
// value sealed here into memory for the process' lifetime (the app is a single instance and nothing else writes this file): the getters
// (gate · pairing · webSession) answer from there, never from the keychain. Values the synchronous API sealed (desktop 0.2.10 and before)
// open the same way: the same key and format (Electron: "Data encrypted with safeStorage.encryptString can be decrypted with
// safeStorage.decryptStringAsync"). One whose key has changed since (shouldReEncrypt) is sealed again and written back. The setters seal
// before they write — in the order they were asked (one after another) — and return a promise.
let usable = false // the key is there (openSealed): what isEncryptionAvailable said before
const opened = new Map() // a sealed value (its base64, as in the file) → what it holds
let order = Promise.resolve()
const inOrder = (fn) => { const p = order.then(fn); order = p.catch(() => {}); return p }
const PROBE = 'pgl-desktop'

// every value sealed in the settings: [its base64, put(another base64) — in its place]
function sealedSpots() {
  const spots = []
  const g = data.gate
  if (g?.enc && typeof g.pass === 'string' && g.pass) spots.push([g.pass, (v) => { data = { ...data, gate: { ...data.gate, pass: v } } }])
  for (const [s, p] of Object.entries(data.runner || {})) {
    if (p?.token?.enc && typeof p.token.v === 'string' && p.token.v) {
      spots.push([p.token.v, (v) => { data = { ...data, runner: { ...data.runner, [s]: { ...data.runner[s], token: { ...data.runner[s].token, v } } } } }])
    }
  }
  for (const [o, x] of Object.entries(data.webSession || {})) {
    if (x?.enc && typeof x.v === 'string' && x.v) spots.push([x.v, (v) => { data = { ...data, webSession: { ...data.webSession, [o]: { ...data.webSession[o], v } } } }])
  }
  return spots
}
// (what the settings no longer hold leaves memory too)
function prune() {
  const live = new Set(sealedSpots().map(([b]) => b))
  for (const k of opened.keys()) if (!live.has(k)) opened.delete(k)
}
const sealB64 = async (v) => Buffer.from(await safe.encryptStringAsync(v)).toString('base64')

// → whether the keychain can be used here. Never throws; a value that cannot be opened (another key, the keychain refused) stays in the
// file as it is and reads as nothing — as before
function openSealed() {
  return inOrder(async () => {
    usable = false
    opened.clear()
    if (!safe || typeof safe.isAsyncEncryptionAvailable !== 'function') return false
    try { usable = (await safe.isAsyncEncryptionAvailable()) === true } catch { usable = false }
    // (it says true once the encryptor is made, with a key or without — the keychain refused: then sealing fails)
    if (usable) { try { usable = !!(await safe.encryptStringAsync(PROBE))?.length } catch { usable = false } }
    let resealed = false
    for (const [b64, put] of sealedSpots()) {
      try {
        const r = await safe.decryptStringAsync(Buffer.from(b64, 'base64'))
        const value = String(r?.result ?? '')
        opened.set(b64, value)
        if (r?.shouldReEncrypt && usable && value) {
          try { const again = await sealB64(value); put(again); opened.set(again, value); resealed = true } catch { /* stays as it was: it opens */ }
        }
      } catch { /* not opened: reads as nothing */ }
    }
    if (resealed) { save(); prune() }
    return usable
  })
}

// basic-auth pair: the password sealed where the keychain can be used, else only base64 (as before)
function setGate(user, pass) {
  return inOrder(async () => {
    if (!user) return set({ gate: null })
    const p = String(pass || '')
    if (!usable) return set({ gate: { user, pass: Buffer.from(p).toString('base64'), enc: false } })
    const b = p ? await sealB64(p) : ''
    if (b) opened.set(b, p)
    set({ gate: { user, pass: b, enc: true } })
    prune()
    return data
  })
}
function gate() {
  const g = data.gate
  if (!g?.user) return null
  if (g.enc) return { user: g.user, pass: (g.pass && opened.get(g.pass)) || '' }
  try { return { user: g.user, pass: Buffer.from(g.pass || '', 'base64').toString() } } catch { return { user: g.user, pass: '' } }
}

// ---------- the local runner's pairing (one per server) ----------
async function seal(v) {
  if (!usable) return { v: Buffer.from(v).toString('base64'), enc: false }
  const b = await sealB64(v)
  opened.set(b, v)
  return { v: b, enc: true }
}
const unseal = (x) => {
  if (x.enc) return (typeof x.v === 'string' && opened.get(x.v)) || ''
  try { return Buffer.from(x.v || '', 'base64').toString() } catch { return '' }
}
function setPairing(server, { token, deviceId, userId, userName = '' }) {
  return inOrder(async () => {
    const sealed = await seal(String(token))
    const all = { ...(data.runner || {}) }
    all[server] = { token: sealed, deviceId, userId, userName }
    const out = { ...(data.runnerOptOut || {}) }
    if (out[server]) out[server] = out[server].filter((u) => u !== userId)
    set({ runner: all, runnerOptOut: out })
    prune()
    return data
  })
}
function pairing(server) {
  const p = (data.runner || {})[server]
  if (!p?.token) return null
  const token = unseal(p.token)
  return token ? { token, deviceId: p.deviceId, userId: p.userId, userName: p.userName || '' } : null
}
// optOut: this person disconnected this computer on purpose — the page does not pair it again by itself. (After a pairing still being
// sealed — in order)
function forgetPairing(server, { optOut = false } = {}) {
  return inOrder(() => {
    const all = { ...(data.runner || {}) }
    const was = all[server]
    delete all[server]
    const out = { ...(data.runnerOptOut || {}) }
    if (optOut && was?.userId) out[server] = [...new Set([...(out[server] || []), was.userId])]
    set({ runner: all, runnerOptOut: out })
    prune()
    return data
  })
}
const optedOut = (server, userId) => ((data.runnerOptOut || {})[server] || []).includes(userId)
const FINISH_MINUTES = [1, 3, 5, 10, 30, 60]
const finishMinutesOf = (v) => (FINISH_MINUTES.includes(Number(v)) ? Number(v) : 5)
// 「브라우저 작업은 내 PC에서」 — this PC's own consent (0.2.3; server lib/browserRemote.js routeOf): 'own' (the person's own tasks — the
// default) · 'all' (also tasks nobody watches: process steps, scheduled and agents' runs) · 'off'
const BROWSER_PREFS = ['own', 'all', 'off']
const browserPrefOf = (v) => (BROWSER_PREFS.includes(v) ? v : 'own')
// 「권한 확인」 — how the person's CLI asks before it acts in a run's terminal (0.2.12; 2026-11-29 「기본적으로 오토모드로 쉘을 띄울 때부터 띄울 수
// 없나?」): 'auto' (the default) · 'edits' · 'ask'
const PERMISSION_PREFS = ['auto', 'edits', 'ask']
// (fallback: what an unknown value becomes — 'auto' for what is stored; the page's unknown value keeps the current setting — main.js)
const permissionPrefOf = (v, fallback = 'auto') => (PERMISSION_PREFS.includes(v) ? v : fallback)
const runnerPrefs = () => ({ enabled: data.runnerPrefs?.enabled !== false, ask: data.runnerPrefs?.ask === true, finishMinutes: finishMinutesOf(data.runnerPrefs?.finishMinutes),
  browser: browserPrefOf(data.runnerPrefs?.browser), permission: permissionPrefOf(data.runnerPrefs?.permission) })

// ---------- the web app's sign-in (0.2.6 — main.js pgl:session:*) ----------
// Only sealed: when the keychain cannot be used (some Linux — no keyring, or the 'basic_text' store, whose key is the same everywhere)
// nothing is kept here and the page keeps its sign-in as it did before. noSeal: tests only (main.js — an app that is not packaged).
let noSeal = false
const setNoSeal = (v) => { noSeal = !!v }
function canSealWeb() {
  if (noSeal || !usable) return false
  try { if (process.platform === 'linux' && safe.getSelectedStorageBackend?.() === 'basic_text') return false } catch { /* older Electron */ }
  return true
}
const MAX_WEB_SESSION = 64 * 1024
// (from memory — openSealed opened it at the start, setWebSession put it there)
function webSession(origin) {
  const x = (data.webSession || {})[origin]
  if (!x?.enc || typeof x.v !== 'string' || !canSealWeb()) return null
  return opened.get(x.v) || null
}
// → a promise of false when it was not kept (the keychain refused, too long, or the settings file could not be written): the page then
// holds it for this load only, and a copy in its own storage stays there. true: sealed and on the disk
function setWebSession(origin, value) {
  const v = String(value ?? '')
  if (!origin || !canSealWeb() || !v || v.length > MAX_WEB_SESSION) return Promise.resolve(false)
  return inOrder(async () => {
    let sealed
    try { sealed = await sealB64(v) } catch { return false }
    if (!sealed) return false
    const kept = [...new Set([...(data.webSessionKept || []).filter((o) => o !== origin), origin])].slice(-50)
    if (!setSaved({ webSession: { ...(data.webSession || {}), [origin]: { v: sealed, enc: true } }, webSessionKept: kept })) return false
    opened.set(sealed, v)
    prune()
    return true
  })
}
// this origin's sign-in has been kept here before (a sign-out since does not change it)
const webSessionKept = (origin) => !!origin && (data.webSessionKept || []).includes(origin)
// → a promise of whether it is gone from the disk (after a sign-in still being sealed — in order)
function forgetWebSession(origin) {
  return inOrder(() => {
    if (!(data.webSession || {})[origin]) return true
    const all = { ...data.webSession }
    delete all[origin]
    const ok = setSaved({ webSession: all })
    if (ok) prune()
    return ok
  })
}

// ---------- the folders of this computer kept as Lite folders (runner/sync.js) — one person's on one server ----------
// put(entry) adds or replaces that person's entry for entry.folderId; another person's entries on the same server are never seen or changed
function folderStore(server, userId) {
  const uid = String(userId || '')
  const listOf = () => ((data.folders || {})[server] || []).filter((e) => e && typeof e === 'object')
  const mine = () => listOf().filter((e) => e.userId === uid)
  const write = (list) => set({ folders: { ...(data.folders || {}), [server]: list } })
  return {
    all: () => mine().map((e) => ({ ...e })),
    get: (folderId) => { const e = mine().find((x) => x.folderId === folderId); return e ? { ...e } : null },
    // (in its place: the list keeps the order the folders were connected in)
    put: (entry) => {
      const list = listOf()
      const at = list.findIndex((e) => e.userId === uid && e.folderId === entry.folderId)
      const next = { ...entry, userId: uid }
      write(at < 0 ? [...list, next] : list.map((e, i) => (i === at ? next : e)))
    },
    drop: (folderId) => write(listOf().filter((e) => !(e.userId === uid && e.folderId === folderId))),
  }
}

// ---------- the variations' working copies on this computer (runner/seats.js) — one person's on one server ----------
// the same shape as folderStore, keyed by the variation
function seatStore(server, userId) {
  const uid = String(userId || '')
  const listOf = () => ((data.seats || {})[server] || []).filter((e) => e && typeof e === 'object')
  const mine = () => listOf().filter((e) => e.userId === uid)
  const write = (list) => set({ seats: { ...(data.seats || {}), [server]: list } })
  return {
    all: () => mine().map((e) => ({ ...e })),
    get: (variationId) => { const e = mine().find((x) => x.variationId === variationId); return e ? { ...e } : null },
    put: (entry) => {
      const list = listOf()
      const at = list.findIndex((e) => e.userId === uid && e.variationId === entry.variationId)
      const next = { ...entry, userId: uid }
      write(at < 0 ? [...list, next] : list.map((e, i) => (i === at ? next : e)))
    },
    drop: (variationId) => write(listOf().filter((e) => !(e.userId === uid && e.variationId === variationId))),
  }
}

module.exports = { init, openSealed, get, set, useServer, noteAuthOrigins, setGate, gate, setPairing, pairing, forgetPairing, optedOut, runnerPrefs, finishMinutesOf, FINISH_MINUTES, browserPrefOf, BROWSER_PREFS, permissionPrefOf, PERMISSION_PREFS, folderStore,
  seatStore, canSealWeb, setNoSeal, webSession, setWebSession, forgetWebSession, webSessionKept, MAX_WEB_SESSION }
