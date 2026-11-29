'use strict'
// The app window's Google sign-in, carried into the person's task browser (desktop 0.2.10 — 2026-11-29 feedback: a browser task on
// NotebookLM stopped at Google's sign-in although the person had signed in to the app with Google). The app's window (the Lite web app,
// the default session) and the task browser (persist:pgl-browser-<person>, host.js) keep their cookies apart; a Google sign-in made in
// the window through the web app's 「Google 로 로그인」 stays there. When the task browser is opened for a person (host.open) and it
// has no Google sign-in of its own, the window's Google account cookies are copied into it — the task's Google sites (NotebookLM, Drive,
// Gmail on the web) find the person signed in, as in the window.
//   · Only Google's: cookies whose domain is google.com or under it (.google.com, accounts.google.com, notebooklm.google.com …) — never
//     the Lite server's, its Supabase sign-in's or any other site's (the task browser must keep away from the Lite app and its sign-in —
//     policy.js agentMay: may() is asked too, for every cookie's host). The window's own Lite sign-in is not a cookie of google.com.
//   · Only when the window is signed in (a sign-in cookie — SIGNED_IN — is there) and the task browser is not: a Google sign-in the person
//     made in the task browser themselves (maybe another account, on purpose) is never overwritten, nor added to.
//   · As they are: value, path, host-only or domain, secure, httpOnly, sameSite; a cookie with an expiry keeps it, a session cookie stays a
//     session cookie (gone when the app quits, as in the window); an expired one is not copied.
//   · Each sign-in of the window once into each person's browser (record: <userData>/browser-google.json — carried[person] = the sign-in's
//     fingerprint, a hash of its sign-in cookies, never the cookies): a person who signed out of Google in the task browser, or whose
//     copy Google ended, is not signed in again by itself with the same sign-in — a new sign-in of the window is carried again.
//   · One person's: the window's cookies are this PC's, not the Lite person's — on a PC several people use, the Google sign-in someone
//     made in the window stays in it after they sign out of the app (the web app's sign-out ends its own session, not Google's). A
//     sign-in is carried to one person only: owners[fingerprint] is the person it was first carried to, or the person who was signed in
//     to the app when they signed out of it (noteOwner — main.js pgl:runner:forget); another person's browser does not get it.
//   · Signing out of the app does not touch the copy: the task browser keeps the Google sign-in until the person signs out of Google in it
//     (「이 PC에서 보기」 · the Google account menu) — nothing deletes it by itself. Signing out of Google in the window does not reach the
//     copy's cookies either (Google may end that session on its side for both).
//   · The account is not named: which account a Google cookie belongs to is not in the cookie (Google's own account list is an
//     undocumented call over the network) — the open's answer says only that the sign-in was carried (host.js open → { google: 'carried' }).
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')

// the cookies only a signed-in Google session has (.google.com — SID · __Secure-1PSID · __Secure-3PSID; accounts.google.com — LSID ·
// __Host-1PLSID · __Host-3PLSID). Not the ones a signed-out visit gets too (NID, AEC, consent) nor the rotating ones (…PSIDTS, …PSIDCC)
const SIGNED_IN = new Set(['SID', '__Secure-1PSID', '__Secure-3PSID', 'LSID', '__Host-1PLSID', '__Host-3PLSID'])
const MAX_OWNERS = 20, MAX_CARRIED = 50
const hostOf = (domain) => String(domain || '').toLowerCase().replace(/^\.+/, '').replace(/\.+$/, '')
const googleDomain = (domain) => { const h = hostOf(domain); return h === 'google.com' || h.endsWith('.google.com') }
const live = (c, now) => !(c.expirationDate && c.expirationDate * 1000 <= now)
const isSignIn = (c, now = Date.now()) => SIGNED_IN.has(c.name) && !!c.value && googleDomain(c.domain) && live(c, now)
const signedIn = (cookies, now = Date.now()) => cookies.some((c) => isSignIn(c, now))
// a sign-in by its sign-in cookies (they stay the same for the sign-in's life): 32 hex of their hash
const fingerprint = (cookies, now = Date.now()) => crypto.createHash('sha256')
  .update(cookies.filter((c) => isSignIn(c, now)).map((c) => `${hostOf(c.domain)}\t${c.name}\t${c.value}`).sort().join('\n')).digest('hex').slice(0, 32)

// Google's cookies of a session (Electron's filter takes the domain and those under it; ours again — and may())
async function googleCookies(ses, may = () => true) {
  if (typeof ses?.cookies?.get !== 'function') return []
  const all = await ses.cookies.get({ domain: 'google.com' })
  return (Array.isArray(all) ? all : []).filter((c) => c && typeof c.name === 'string' && googleDomain(c.domain) && may(hostOf(c.domain)))
}
// what cookies.set takes for a cookie as cookies.get gave it
function toSet(c) {
  const at = hostOf(c.domain)
  const p = typeof c.path === 'string' && c.path.startsWith('/') ? c.path : '/'
  return {
    url: `https://${at}${p}`, name: c.name, value: String(c.value ?? ''), path: p, secure: !!c.secure, httpOnly: !!c.httpOnly,
    // (host-only stays host-only — __Host- cookies must have no domain)
    ...(c.hostOnly ? {} : { domain: c.domain }),
    ...(c.session || !c.expirationDate ? {} : { expirationDate: c.expirationDate }),
    ...(c.sameSite ? { sameSite: c.sameSite } : {}),
  }
}

const readRecord = (file) => {
  try { const r = JSON.parse(fs.readFileSync(file, 'utf8')); return { owners: { ...(r?.owners || {}) }, carried: { ...(r?.carried || {}) } } } catch { return { owners: {}, carried: {} } }
}
const keepLast = (o, n) => Object.fromEntries(Object.entries(o).slice(-n))
function writeRecord(file, r) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify({ owners: keepLast(r.owners, MAX_OWNERS), carried: keepLast(r.carried, MAX_CARRIED) }), { mode: 0o600 })
}
const recordFile = (dir) => (dir ? path.join(dir, 'browser-google.json') : '')

// from: the window's session · to: the person's task browser session · person: the Lite person (its id) · file: the record (no record —
// nothing is carried) · may(host): the task browser may go there (host.js — never the Lite app or its sign-in)
// → { carried: n } or { skipped: 'none' | 'own' | 'someone-else' | 'before' | 'failed' | 'no-record' }
async function carry({ from, to, person, file, may = () => true, log = () => {}, now = Date.now() } = {}) {
  if (!file || !person) return { skipped: 'no-record' }
  if (!from || !to || from === to) return { skipped: 'none' }
  const theirs = await googleCookies(from, may)
  if (!signedIn(theirs, now)) return { skipped: 'none' }
  // (a sign-in of the task browser's own — whatever account — stays as it is)
  if (signedIn(await googleCookies(to, may), now)) return { skipped: 'own' }
  const fp = fingerprint(theirs, now)
  const rec = readRecord(file)
  const owner = rec.owners[fp]
  if (owner && owner !== String(person)) return { skipped: 'someone-else' }
  if (rec.carried[String(person)] === fp) return { skipped: 'before' }
  let n = 0
  for (const c of theirs) {
    if (!live(c, now)) continue
    try { await to.cookies.set(toSet(c)); n++ } catch (e) { log('[browser] google sign-in: a cookie was not set', String(e?.message || e).slice(0, 80)) }
  }
  // (counted as carried only when the task browser is signed in now)
  if (!signedIn(await googleCookies(to, may), Date.now())) return { skipped: 'failed' }
  try { await to.cookies.flushStore?.() } catch { /* written later by itself */ }
  if (!owner) rec.owners[fp] = String(person)
  delete rec.carried[String(person)]
  rec.carried[String(person)] = fp
  try { writeRecord(file, rec) } catch (e) { log('[browser] google sign-in record', e.message) }
  return { carried: n }
}

// The person signs out of the app (or disconnects this PC): the window's Google sign-in now — if it is nobody's yet — is theirs, and is not
// carried into another person's browser (main.js pgl:runner:forget)
async function noteOwner({ from, person, file, now = Date.now() } = {}) {
  if (!file || !person) return false
  const theirs = await googleCookies(from)
  if (!signedIn(theirs, now)) return false
  const fp = fingerprint(theirs, now)
  const rec = readRecord(file)
  if (rec.owners[fp]) return false
  rec.owners[fp] = String(person)
  writeRecord(file, rec)
  return true
}

module.exports = { carry, noteOwner, recordFile, googleDomain, signedIn, fingerprint, toSet, SIGNED_IN }
