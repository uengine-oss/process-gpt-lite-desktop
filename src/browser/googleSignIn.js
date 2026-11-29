'use strict'
// The app window's Google sign-in, carried into the person's task browser (desktop 0.2.10 — 2026-11-29 feedback: a browser task on
// NotebookLM stopped at Google's sign-in although the person had signed in to the app with Google). The app's window (the Lite web app,
// the default session) and the task browser (persist:pgl-browser-<person>, host.js) keep their cookies apart; a Google sign-in made in
// the window through the web app's 「Google 로 로그인」 stays there. At the start of a task the person is there for (host.js begin without
// noPrivate — never on open alone, never for a task nobody watches), when the task browser has no Google sign-in of its own, the
// window's Google account cookies are copied into it: the task's Google sites (NotebookLM, Drive, Gmail on the web) find the person
// signed in, as in the window.
//   · Only Google's: cookies whose domain is google.com or under it (.google.com, accounts.google.com, notebooklm.google.com …) — never
//     the Lite server's, its Supabase sign-in's or any other site's (the task browser must keep away from the Lite app and its sign-in —
//     policy.js agentMay: may() is asked too, for every cookie's host). The window's own Lite sign-in is not a cookie of google.com.
//   · Only when the window is signed in (a sign-in cookie — SIGNED_IN — is there) and the task browser is not: a Google sign-in the person
//     made in the task browser themselves (maybe another account, on purpose) is never overwritten, nor added to. Not while a window of
//     the task browser is shown on this PC either (host.js — the person may be signing in there right now).
//   · Only to the person it is theirs, by a positive binding (owners[fingerprint] = person — the window's cookies are this PC's, not the
//     Lite person's: on a PC several people use, the Google sign-in someone made in the window stays in it after they leave the app, and
//     a Lite session can end without a sign-out). A sign-in is someone's when
//       (a) the window completed it into the Lite sign-in — accounts.google.com, then the sign-in's /auth/v1/callback (signInWatch) — and
//           a person paired this PC right after it (main.js pgl:runner:pair → bindSignedIn): that person; or
//       (b) Google's own account list for the window (ListAccounts, read with the window's cookies — never the task browser's) holds
//           exactly one account, and its email is the Lite person's (the server's welcome names it) — that person.
//     Neither (a sign-in already there when the app was updated, a changed sign-in nobody completed here, an email that cannot be read
//     or does not match, several accounts): nothing is carried. A binding is never moved to another person. Several accounts in the
//     window's list (when it can be read) are never carried, whatever bound them. The email is never kept — the record holds the
//     person's id and a hash of the sign-in.
//   · As they are: value, path, host-only or domain, secure, httpOnly, sameSite; a cookie with an expiry keeps it, a session cookie stays a
//     session cookie (gone when the app quits, as in the window); an expired one is not copied. All of the window's sign-in cookies must
//     be in the task browser afterwards — otherwise what was set is taken out again (what it replaced put back) and nothing is carried.
//   · Each sign-in once into each person's browser (record: <userData>/browser-google.json, written whole — a temporary file renamed —
//     read again just before; one that cannot be read carries and binds nothing): a person who signed out of Google in the task browser,
//     or whose copy Google ended, is not signed in again with the same sign-in — a new sign-in of the window is carried again.
//   · One Google session in two places: the copy is the window's session, not a new sign-in — signing out of Google in the task browser
//     may end the window's Google sign-in too (and the other way round). Nothing here ever writes into the window's session.
//   · Signing out of the app does not touch the copy: the task browser keeps the Google sign-in, for later tasks on this PC too (with
//     「모두」 also the ones nobody watches), until the person signs out of Google in it (「이 PC에서 보기」 · the Google account menu).
//   · The account is not shown to the person here (the email is read only to compare it).
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')

// the cookies only a signed-in Google session has (.google.com — SID · __Secure-1PSID · __Secure-3PSID; accounts.google.com — LSID ·
// __Host-1PLSID · __Host-3PLSID). Not the ones a signed-out visit gets too (NID, AEC, consent) nor the rotating ones (…PSIDTS, …PSIDCC)
const SIGNED_IN = new Set(['SID', '__Secure-1PSID', '__Secure-3PSID', 'LSID', '__Host-1PLSID', '__Host-3PLSID'])
// Google's list of the accounts a browser's cookies are signed in to — what Chromium itself reads (google_apis/gaia ListAccounts)
const LIST_ACCOUNTS = 'https://accounts.google.com/ListAccounts?gpsia=1&source=ChromiumBrowser&json=standard'
const MAX_OWNERS = 20, MAX_CARRIED = 50
// a Google sign-in counts as completed into the Lite sign-in when its callback comes within PASS_MS of accounts.google.com, and binds to a
// pairing within BIND_MS of that callback
const PASS_MS = 15 * 60_000, BIND_MS = 3 * 60_000
const hostOf = (domain) => String(domain || '').toLowerCase().replace(/^\.+/, '').replace(/\.+$/, '')
const googleDomain = (domain) => { const h = hostOf(domain); return h === 'google.com' || h.endsWith('.google.com') }
const live = (c, now) => !(c.expirationDate && c.expirationDate * 1000 <= now)
const isSignIn = (c, now = Date.now()) => SIGNED_IN.has(c.name) && !!c.value && googleDomain(c.domain) && live(c, now)
const signedIn = (cookies, now = Date.now()) => cookies.some((c) => isSignIn(c, now))
// a sign-in by its sign-in cookies (they stay the same for the sign-in's life): 32 hex of their hash
const fingerprint = (cookies, now = Date.now()) => crypto.createHash('sha256')
  .update(cookies.filter((c) => isSignIn(c, now)).map((c) => `${hostOf(c.domain)}\t${c.name}\t${c.value}`).sort().join('\n')).digest('hex').slice(0, 32)
const sameCookie = (a, b) => a.name === b.name && hostOf(a.domain) === hostOf(b.domain) && (a.path || '/') === (b.path || '/')

// Google's cookies of a session (Electron's filter takes the domain and those under it; ours again — and may())
async function googleCookies(ses, may = () => true) {
  if (typeof ses?.cookies?.get !== 'function') return []
  const all = await ses.cookies.get({ domain: 'google.com' })
  return (Array.isArray(all) ? all : []).filter((c) => c && typeof c.name === 'string' && googleDomain(c.domain) && may(hostOf(c.domain)))
}
// what cookies.set takes for a cookie as cookies.get gave it — null when its host does not make a web address of its own
function toSet(c) {
  const at = hostOf(c.domain)
  let u
  try { u = new URL(`https://${at}/`) } catch { return null }
  if (!at || u.hostname !== at) return null
  u.pathname = typeof c.path === 'string' && c.path.startsWith('/') ? c.path : '/'
  return {
    url: u.href, name: c.name, value: String(c.value ?? ''), path: u.pathname, secure: !!c.secure, httpOnly: !!c.httpOnly,
    // (host-only stays host-only — __Host- cookies must have no domain)
    ...(c.hostOnly ? {} : { domain: c.domain }),
    ...(c.session || !c.expirationDate ? {} : { expirationDate: c.expirationDate }),
    ...(c.sameSite ? { sameSite: c.sameSite } : {}),
  }
}

// ---- the record: { owners: { [fingerprint]: person }, carried: { [person]: fingerprint } } ----
const recordFile = (dir) => (dir ? path.join(dir, 'browser-google.json') : '')
const plain = (o) => !!o && typeof o === 'object' && !Array.isArray(o)
// → the record; an empty one when there is none yet; null when it is there and cannot be read (nothing is carried or bound then)
function readRecord(file) {
  let text
  try { text = fs.readFileSync(file, 'utf8') } catch (e) { return e?.code === 'ENOENT' ? { owners: {}, carried: {} } : null }
  try {
    const r = JSON.parse(text)
    if (!plain(r) || (r.owners !== undefined && !plain(r.owners)) || (r.carried !== undefined && !plain(r.carried))) return null
    return { owners: { ...(r.owners || {}) }, carried: { ...(r.carried || {}) } }
  } catch { return null }
}
const keepLast = (o, n) => Object.fromEntries(Object.entries(o).slice(-n))
// read again, changed by change(rec) (false: leave it), written whole — a temporary file (0600) renamed over it → true when written
function updateRecord(file, change) {
  const rec = readRecord(file)
  if (!rec || change(rec) === false) return false
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`
  try {
    fs.writeFileSync(tmp, JSON.stringify({ owners: keepLast(rec.owners, MAX_OWNERS), carried: keepLast(rec.carried, MAX_CARRIED) }), { mode: 0o600 })
    fs.renameSync(tmp, file)
  } catch (e) { try { fs.rmSync(tmp, { force: true }) } catch { /* gone */ } throw e }
  return true
}

// ---- (a) a Google sign-in the window completed into the Lite sign-in (main.js: every navigation of the app's main window) ----
// saw(url, {authOrigins}): accounts.google.com, then — within PASS_MS — the sign-in's /auth/v1/callback (no error) on one of the
// server's sign-in origins: completed. take(): it was completed a moment ago (BIND_MS) — once. reset(): the person signed out.
function signInWatch({ now = () => Date.now() } = {}) {
  let passAt = 0, doneAt = 0
  return {
    saw(url, { authOrigins = [] } = {}) {
      let u
      try { u = new URL(String(url)) } catch { return null }
      if (u.protocol === 'https:' && hostOf(u.hostname) === 'accounts.google.com') { passAt = now(); return 'google' }
      const origins = (Array.isArray(authOrigins) ? authOrigins : []).map((o) => { try { return new URL(o).origin } catch { return '' } }).filter(Boolean)
      if (passAt && now() - passAt <= PASS_MS && origins.includes(u.origin) && /\/auth\/v1\/callback\/?$/.test(u.pathname) && !u.searchParams.has('error')) {
        passAt = 0
        doneAt = now()
        return 'done'
      }
      return null
    },
    take() { const ok = !!doneAt && now() - doneAt <= BIND_MS; doneAt = 0; return ok },
    reset() { passAt = 0; doneAt = 0 },
  }
}
// the window's Google sign-in now is person's (the one who paired right after completing it) — never taken from someone it is bound to
// → 'bound' · 'none' (no sign-in) · 'taken' (someone else's) · 'record' (the record cannot be read or written)
async function bindSignedIn({ from, person, file, now = Date.now() } = {}) {
  if (!file || !person) return 'record'
  const theirs = await googleCookies(from)
  if (!signedIn(theirs, now)) return 'none'
  const fp = fingerprint(theirs, now)
  let out = 'bound'
  try {
    if (!updateRecord(file, (rec) => {
      if (rec.owners[fp] && rec.owners[fp] !== String(person)) { out = 'taken'; return false }
      rec.owners[fp] = String(person)
    }) && out === 'bound') out = 'record'
  } catch { out = 'record' }
  return out
}

// ---- (b) Google's own account list for the window ----
// ListAccounts' answer → [{email}] (one an account), or null when it is not what is expected (then nothing is read from it)
function parseListAccounts(text) {
  let s = String(text || '').trim()
  if (s.startsWith(")]}'")) s = s.slice(4).trim()
  let j
  try { j = JSON.parse(s) } catch { return null }
  if (!Array.isArray(j) || j[0] !== 'gaia.l.a.r' || !Array.isArray(j[1])) return null
  const out = []
  for (const a of j[1]) {
    if (!Array.isArray(a) || a[0] !== 'gaia.l.a' || typeof a[3] !== 'string' || !/^[^@\s]+@[^@\s]+$/.test(a[3].trim())) return null
    out.push({ email: a[3].trim() })
  }
  return out
}
// with the window's own cookies (its session's fetch — never the task browser's), at most 5 s → [{email}] or null
async function listAccounts(from, { ms = 5000 } = {}) {
  if (typeof from?.fetch !== 'function') return null
  try {
    const r = await from.fetch(LIST_ACCOUNTS, { method: 'GET', credentials: 'include', cache: 'no-store', signal: AbortSignal.timeout(ms) })
    if (!r?.ok) return null
    return parseListAccounts(await r.text())
  } catch { return null }
}

// ---- the copy ----
// what was set comes out again, and what it replaced goes back
async function undo(to, set, before) {
  for (const d of set) { try { await to.cookies.remove?.(d.url, d.name) } catch { /* not there */ } }
  for (const b of before) {
    if (!set.some((d) => sameCookie(b, { name: d.name, domain: d.domain || new URL(d.url).hostname, path: d.path }))) continue
    const d = toSet(b)
    if (d) { try { await to.cookies.set(d) } catch { /* gone */ } }
  }
}
// from: the window's session · to: the person's task browser session · person: the Lite person (its id) · email: the Lite person's email
// (the server's welcome — '' when it does not say) · file: the record (none — nothing is carried) · may(host): the task browser may go
// there (host.js — never the Lite app or its sign-in) · cache: a Map for Google's account list, by sign-in (a few minutes)
// → { carried: n, by: 'sign-in' | 'email' } or { skipped: 'none' | 'own' | 'record' | 'someone-else' | 'before' | 'several' | 'unbound' |
//   'failed' | 'no-record' }
async function carry({ from, to, person, email = '', file, may = () => true, log = () => {}, now = Date.now(), cache = null } = {}) {
  if (!file || !person) return { skipped: 'no-record' }
  if (!from || !to || from === to) return { skipped: 'none' }
  const who = String(person)
  const theirs = await googleCookies(from, may)
  if (!signedIn(theirs, now)) return { skipped: 'none' }
  // (a sign-in of the task browser's own — whatever account — stays as it is)
  if (signedIn(await googleCookies(to, may), now)) return { skipped: 'own' }
  const rec = readRecord(file)
  if (!rec) return { skipped: 'record' }
  const fp = fingerprint(theirs, now)
  const owner = rec.owners[fp]
  if (owner && owner !== who) return { skipped: 'someone-else' }
  if (rec.carried[who] === fp) return { skipped: 'before' }
  let accounts = null
  const had = cache?.get(fp)
  if (had && had.until > Date.now()) accounts = had.accounts
  else {
    accounts = await listAccounts(from)
    cache?.set(fp, { accounts, until: Date.now() + 5 * 60_000 })
  }
  if (accounts && accounts.length > 1) return { skipped: 'several' }
  // (no binding yet: only by the email — one account, the Lite person's)
  const byEmail = !owner
  if (byEmail && !(email && accounts?.length === 1 && accounts[0].email.toLowerCase() === String(email).trim().toLowerCase())) return { skipped: 'unbound' }
  const before = await googleCookies(to)
  const set = []
  for (const c of theirs) {
    if (!live(c, now)) continue
    const d = toSet(c)
    if (!d) continue
    try { await to.cookies.set(d); set.push(d) } catch (e) { log('[browser] google sign-in: a cookie was not set', String(e?.message || e).slice(0, 80)) }
  }
  // (all of the window's sign-in cookies, as they are there — or none of it)
  const after = await googleCookies(to)
  const whole = theirs.filter((c) => isSignIn(c, now)).every((c) => after.some((a) => sameCookie(a, c) && a.value === c.value))
  if (!whole) { await undo(to, set, before); return { skipped: 'failed' } }
  let out = null
  try {
    if (!updateRecord(file, (r) => {
      if (r.owners[fp] && r.owners[fp] !== who) { out = 'someone-else'; return false }
      if (byEmail) r.owners[fp] = who
      delete r.carried[who]
      r.carried[who] = fp
    })) out ||= 'record'
  } catch { out = 'record' }
  if (out) { await undo(to, set, before); return { skipped: out } }
  try { await to.cookies.flushStore?.() } catch { /* written later by itself */ }
  return { carried: set.length, by: byEmail ? 'email' : 'sign-in' }
}

module.exports = { carry, bindSignedIn, signInWatch, listAccounts, parseListAccounts, readRecord, recordFile, googleDomain, signedIn, fingerprint, toSet, SIGNED_IN, LIST_ACCOUNTS, PASS_MS, BIND_MS }
