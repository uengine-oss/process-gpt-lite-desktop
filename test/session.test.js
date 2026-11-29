'use strict'
// The web app's sign-in kept by the app (desktop 0.2.6 — settings.js webSession, src/sessionIpc.js pgl:session:*): sealed with the system's
// keychain (safeStorage — here a stand-in that changes every byte), per server origin, never written as it is; nothing kept when it cannot
// be sealed. 0.2.11: only safeStorage's asynchronous API — the keychain read once a start (openSealed), the synchronous API never called
// (gone in Electron 46; in Electron 45 a second read of the keychain), values the synchronous API sealed before still open.
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const settings = require('../src/settings')
const { sessionIpc } = require('../src/sessionIpc')

const flip = (b) => Buffer.from([...b].map((x) => x ^ 0x5a))
// the synchronous API's way of sealing (desktop 0.2.10 and before): the same key and format as the asynchronous one's ('v10')
const legacySeal = (s) => Buffer.concat([Buffer.from('v10'), flip(Buffer.from(s))]).toString('base64')
// safeStorage as Electron 45 has it. reads: the keychain read — once, when the asynchronous encryptor is first asked for (os_crypt_async
// keeps its key — the cookies' sealing asks the same one). calls: each asynchronous call after the start. The synchronous API throws.
// available false: no key (the keychain refused — Electron's isAsyncEncryptionAvailable still says true, sealing fails) · none: no encryptor
// at all · prefix: the key sealing uses now ('v11' — a key rotated since: values sealed with 'v10' open and are to be sealed again)
function keychain({ available = true, none = false, backend, prefix = 'v10' } = {}) {
  const k = { reads: 0, calls: 0, sync: 0 }
  const ask = () => { k.calls++; if (!k.asked) { k.asked = true; k.reads++ } }
  const sync = () => { k.sync++; throw new Error('the synchronous safeStorage API (not in Electron 46)') }
  return Object.assign(k, {
    isEncryptionAvailable: sync,
    encryptString: sync,
    decryptString: sync,
    isAsyncEncryptionAvailable: async () => { ask(); return !none },
    encryptStringAsync: async (s) => {
      ask()
      if (none || !available) throw new Error('Error while encrypting the text provided to safeStorage.encryptStringAsync.')
      return s ? Buffer.concat([Buffer.from(prefix), flip(Buffer.from(s))]) : Buffer.alloc(0)
    },
    decryptStringAsync: async (b) => {
      ask()
      if (!b.length) return { result: '', shouldReEncrypt: false }
      if (none || !available) throw new Error('safeStorage.decryptStringAsync is temporarily unavailable. Please try again.')
      const tag = b.subarray(0, 3).toString()
      if (!['v10', 'v11'].includes(tag)) throw new Error('Error while decrypting the ciphertext provided to safeStorage.decryptStringAsync.')
      return { result: flip(b.subarray(3)).toString(), shouldReEncrypt: tag !== prefix }
    },
    ...(backend ? { getSelectedStorageBackend: () => backend } : {}),
  })
}
// as main.js start(): the settings read, then what is sealed opened — once
async function start(dir, k) {
  settings.init(dir, k)
  await settings.openSealed()
  return k
}
const session = JSON.stringify({ session: { access_token: 'eyJhbGciOi.access-token-value.sig', refresh_token: 'refresh-token-value-1234', expires_at: 1 } })
async function inDir(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pgl-web-session-'))
  try { return await fn(dir, () => fs.readFileSync(path.join(dir, 'desktop-settings.json'), 'utf8')) } finally { settings.setNoSeal(false); fs.rmSync(dir, { recursive: true, force: true }) }
}

test('로그인은 키체인으로 봉인해 출처마다 둔다 — 설정 파일에는 토큰이 그대로 없고, 앱을 다시 켜도 읽힌다 · 지우면 그 출처만', () => inDir(async (dir, file) => {
  await start(dir, keychain())
  assert.equal(settings.canSealWeb(), true)
  assert.equal(settings.webSession('http://127.0.0.1:5391'), null)
  assert.equal(await settings.setWebSession('http://127.0.0.1:5391', session), true)
  assert.equal(await settings.setWebSession('https://acme.process-gpt.io', '{"other":1}'), true)
  const raw = file()
  for (const secret of ['access-token-value', 'refresh-token-value-1234', 'refresh_token']) assert.ok(!raw.includes(secret), secret)
  assert.equal(JSON.parse(raw).webSession['http://127.0.0.1:5391'].enc, true)
  await start(dir, keychain())
  assert.equal(settings.webSession('http://127.0.0.1:5391'), session, '다시 켜도')
  assert.equal(await settings.forgetWebSession('http://127.0.0.1:5391'), true)
  assert.equal(settings.webSession('http://127.0.0.1:5391'), null)
  assert.equal(settings.webSession('https://acme.process-gpt.io'), '{"other":1}', '다른 서버의 것은 그대로')
  assert.equal(await settings.setWebSession('https://acme.process-gpt.io', 'x'.repeat(settings.MAX_WEB_SESSION + 1)), false, '너무 긴 값')
  assert.equal(await settings.setWebSession('', session), false)
}))

test('봉인할 수 없으면 아무것도 두지 않는다 — 키체인이 없거나(일부 Linux · basic_text) 거절하면 페이지가 지금처럼 스스로 둔다', () => inDir(async (dir, file) => {
  await start(dir, keychain({ none: true }))
  assert.equal(settings.canSealWeb(), false)
  assert.equal(await settings.setWebSession('http://127.0.0.1:5391', session), false)
  assert.ok(!fs.existsSync(path.join(dir, 'desktop-settings.json')) || !file().includes('access-token-value'))
  // the device token's way (base64 where there is no keychain) is not the sign-in's
  assert.equal(settings.get().webSession, undefined)
  // (the keychain refused: the encryptor is there, without a key — Electron's isAsyncEncryptionAvailable says true all the same)
  await start(dir, keychain({ available: false }))
  assert.equal(settings.canSealWeb(), false, '키체인이 거절')
  assert.equal(await settings.setWebSession('http://127.0.0.1:5391', session), false, '키체인이 거절')
  // (before the start has opened anything: nothing can be sealed yet)
  settings.init(dir, keychain())
  assert.equal(settings.canSealWeb(), false, 'openSealed 전')
  const keep = process.platform
  Object.defineProperty(process, 'platform', { value: 'linux' })
  try {
    await start(dir, keychain({ backend: 'basic_text' }))
    assert.equal(settings.canSealWeb(), false, 'basic_text: 어디서나 같은 열쇠')
    await start(dir, keychain({ backend: 'gnome_libsecret' }))
    assert.equal(settings.canSealWeb(), true)
  } finally { Object.defineProperty(process, 'platform', { value: keep }) }
  // (tests: as a computer without a keychain)
  await start(dir, keychain())
  settings.setNoSeal(true)
  assert.equal(settings.canSealWeb(), false)
  assert.equal(settings.webSession('http://127.0.0.1:5391'), null)
}))

test('설정 파일에 쓰지 못하면 「보관했다」고 하지 않는다 — 앱이 쥔 것도 바뀌지 않고, 페이지는 제 저장소의 사본을 지우지 않는다(src/sessionStore.js)', () => inDir(async (dir) => {
  // (the settings folder cannot be made: its parent is a file)
  const blocker = path.join(dir, 'blocker')
  fs.writeFileSync(blocker, '')
  await start(path.join(blocker, 'profile'), keychain())
  assert.equal(settings.canSealWeb(), true)
  assert.equal(await settings.setWebSession('http://127.0.0.1:5391', session), false)
  assert.equal(settings.webSession('http://127.0.0.1:5391'), null)
  assert.equal(settings.webSessionKept('http://127.0.0.1:5391'), false)
}))

test('한 번 보관한 서버는 「보관한 적 있음」이 남는다 — 로그아웃한 뒤에도(페이지 저장소의 사본을 다시 받지 않음)', () => inDir(async (dir) => {
  await start(dir, keychain())
  assert.equal(settings.webSessionKept('http://127.0.0.1:5391'), false)
  assert.equal(await settings.setWebSession('http://127.0.0.1:5391', session), true)
  assert.equal(settings.webSessionKept('http://127.0.0.1:5391'), true)
  assert.equal(await settings.forgetWebSession('http://127.0.0.1:5391'), true)
  await start(dir, keychain())
  assert.equal(settings.webSession('http://127.0.0.1:5391'), null)
  assert.equal(settings.webSessionKept('http://127.0.0.1:5391'), true, '로그아웃한 뒤에도, 다시 켜도')
  assert.equal(settings.webSessionKept('https://acme.process-gpt.io'), false)
}))

test('키체인은 실행마다 한 번 — 비동기 API 로만 읽고(동기 API 는 부르지 않음), 시작한 뒤의 읽기는 메모리에서 · 봉인은 쓰기 전에', () => inDir(async (dir) => {
  const server = 'https://acme.process-gpt.io/lite'
  const token = `pld1_${'a'.repeat(43)}`
  let k = await start(dir, keychain())
  await settings.setGate('gate-user', 'gate-pass')
  await settings.setPairing(server, { token, deviceId: 'd1', userId: 'u1', userName: '사람' })
  assert.equal(await settings.setWebSession('http://127.0.0.1:5391', session), true)
  assert.equal(k.sync, 0, '동기 API 는 한 번도')
  // the next start: one read, everything opened before the window; the getters never go to the keychain
  k = await start(dir, keychain())
  assert.equal(k.reads, 1)
  const after = k.calls
  for (let i = 0; i < 5; i++) {
    assert.deepEqual(settings.gate(), { user: 'gate-user', pass: 'gate-pass' })
    assert.equal(settings.pairing(server).token, token)
    assert.equal(settings.webSession('http://127.0.0.1:5391'), session)
    assert.equal(settings.canSealWeb(), true)
  }
  assert.equal(k.calls, after, '시작한 뒤 읽기는 키체인에 가지 않는다')
  assert.equal(k.sync, 0)
  // (an empty password: kept as nothing sealed)
  await settings.setGate('gate-user', '')
  assert.deepEqual(settings.gate(), { user: 'gate-user', pass: '' })
  await settings.setGate('', '')
  assert.equal(settings.gate(), null)
  assert.equal(k.reads, 1)
  assert.equal(k.sync, 0)
}))

test('앞선 판(동기 API)이 봉인한 값도 그대로 열린다 — 접근 암호 · 기기 토큰 · 로그인, 설정 파일은 바뀌지 않음', () => inDir(async (dir, file) => {
  const server = 'https://acme.process-gpt.io/lite'
  const token = `pld1_${'b'.repeat(43)}`
  // desktop-settings.json as 0.2.10 left it (safeStorage.encryptString)
  fs.writeFileSync(path.join(dir, 'desktop-settings.json'), JSON.stringify({
    server,
    gate: { user: 'gate-user', pass: legacySeal('old-gate-pass'), enc: true },
    runner: { [server]: { token: { v: legacySeal(token), enc: true }, deviceId: 'd1', userId: 'u1', userName: '' } },
    webSession: { 'https://acme.process-gpt.io': { v: legacySeal(session), enc: true } },
    webSessionKept: ['https://acme.process-gpt.io'],
  }, null, 2))
  const before = file()
  const k = await start(dir, keychain())
  assert.equal(k.reads, 1)
  assert.equal(k.sync, 0)
  assert.deepEqual(settings.gate(), { user: 'gate-user', pass: 'old-gate-pass' })
  assert.equal(settings.pairing(server).token, token)
  assert.equal(settings.webSession('https://acme.process-gpt.io'), session)
  assert.equal(file(), before, '다시 봉인할 까닭이 없으면 그대로')
  // (one the keychain cannot open now — refused this time: it reads as nothing and stays in the file for the next start)
  await start(dir, keychain({ available: false }))
  assert.equal(settings.gate().pass, '')
  assert.equal(settings.pairing(server), null)
  assert.equal(settings.webSession('https://acme.process-gpt.io'), null)
  assert.equal(file(), before)
  await start(dir, keychain())
  assert.equal(settings.webSession('https://acme.process-gpt.io'), session, '다음 실행에 다시 열린다')
}))

test('열쇠가 바뀐 값(shouldReEncrypt)은 새 열쇠로 다시 봉인해 둔다 — 한 번 쓰고, 다시 켜도 열린다', () => inDir(async (dir, file) => {
  const server = 'https://acme.process-gpt.io/lite'
  const token = `pld1_${'c'.repeat(43)}`
  fs.writeFileSync(path.join(dir, 'desktop-settings.json'), JSON.stringify({
    gate: { user: 'gate-user', pass: legacySeal('old-gate-pass'), enc: true },
    runner: { [server]: { token: { v: legacySeal(token), enc: true }, deviceId: 'd1', userId: 'u1' } },
    webSession: { 'https://acme.process-gpt.io': { v: legacySeal(session), enc: true } },
  }))
  await start(dir, keychain({ prefix: 'v11' }))
  const tags = (j) => [j.gate.pass, j.runner[server].token.v, j.webSession['https://acme.process-gpt.io'].v].map((b) => Buffer.from(b, 'base64').subarray(0, 3).toString())
  assert.deepEqual(tags(JSON.parse(file())), ['v11', 'v11', 'v11'])
  assert.ok(!file().includes('access-token-value'))
  assert.equal(settings.webSession('https://acme.process-gpt.io'), session)
  const k = await start(dir, keychain({ prefix: 'v11' }))
  const once = file()
  assert.deepEqual(settings.gate(), { user: 'gate-user', pass: 'old-gate-pass' })
  assert.equal(settings.pairing(server).token, token)
  assert.equal(settings.webSession('https://acme.process-gpt.io'), session)
  assert.equal(file(), once, '다시 봉인한 값은 다시 봉인하지 않는다')
  assert.equal(k.sync, 0)
}))

test('봉인은 부른 차례대로 — 봉인하는 동안 들어온 지우기 · 다른 값이 앞지르지 않는다', () => inDir(async (dir) => {
  const server = 'https://acme.process-gpt.io/lite'
  await start(dir, keychain())
  const o = 'http://127.0.0.1:5391'
  const a = settings.setWebSession(o, 'first')
  const b = settings.forgetWebSession(o)
  assert.equal(await a, true)
  assert.equal(await b, true)
  assert.equal(settings.webSession(o), null, '지운 것이 마지막')
  const c = settings.setWebSession(o, 'one'), d = settings.setWebSession(o, 'two')
  await Promise.all([c, d])
  assert.equal(settings.webSession(o), 'two')
  const p = settings.setPairing(server, { token: `pld1_${'d'.repeat(43)}`, deviceId: 'd1', userId: 'u1' })
  const f = settings.forgetPairing(server, { optOut: true })
  await Promise.all([p, f])
  assert.equal(settings.pairing(server), null)
  assert.equal(settings.optedOut(server, 'u1'), true)
}))

// main's side of pglDesktop.session (src/sessionIpc.js — the preload sends these with sendSync): the reply is the event's returnValue
function fakeIpc() {
  const on = new Map()
  return {
    ipcMain: { on: (ch, fn) => on.set(ch, fn) },
    // → {event, replied: promise of the reply}; settled: whether it has been answered yet
    send(ch, origin, ...args) {
      let done
      const replied = new Promise((r) => { done = r })
      const ev = { origin, settled: false }
      Object.defineProperty(ev, 'returnValue', { set: (v) => { ev.settled = true; done(v) } })
      on.get(ch)(ev, ...args)
      return { ev, replied }
    },
  }
}
test('페이지와의 메시지(pgl:session:*) — get 은 메모리에서 바로, set 은 봉인해 디스크에 쓴 뒤에 답한다(true = 보관함) · 고른 서버의 맨 위 화면에만', () => inDir(async (dir, file) => {
  const k = await start(dir, keychain())
  const ipc = fakeIpc()
  sessionIpc({ ipcMain: ipc.ipcMain, settings, allowed: (e) => e.origin !== 'other', originOf: (e) => e.origin })
  const o = 'http://127.0.0.1:5391'
  let r = ipc.send('pgl:session:get', o)
  assert.equal(r.ev.settled, true, '바로')
  assert.deepEqual(await r.replied, { sealed: true, value: null, kept: false })
  r = ipc.send('pgl:session:set', o, session)
  assert.equal(r.ev.settled, false, '봉인하는 동안에는 답하지 않는다')
  assert.equal(await r.replied, true)
  assert.equal(JSON.parse(file()).webSession[o].enc, true, '답할 때는 디스크에')
  const calls = k.calls
  r = ipc.send('pgl:session:get', o)
  assert.equal(r.ev.settled, true)
  assert.deepEqual(await r.replied, { sealed: true, value: session, kept: true })
  assert.equal(k.calls, calls, 'get 은 키체인에 가지 않는다')
  assert.equal(await ipc.send('pgl:session:set', o, 42).replied, false)
  assert.equal(await ipc.send('pgl:session:get', 'other').replied, null, '다른 곳에는 답하지 않는다')
  assert.equal(await ipc.send('pgl:session:set', 'other', 'x').replied, null)
  r = ipc.send('pgl:session:clear', o)
  assert.equal(await r.replied, true)
  assert.deepEqual(await ipc.send('pgl:session:get', o).replied, { sealed: true, value: null, kept: true })
  // (where it cannot be sealed: the page keeps it itself)
  settings.setNoSeal(true)
  assert.deepEqual(await ipc.send('pgl:session:get', o).replied, { sealed: false })
  assert.equal(await ipc.send('pgl:session:set', o, session).replied, false)
  assert.equal(k.sync, 0)
}))

test('src 어디에서도 safeStorage 동기 API(Electron 46 에서 제거 · 키체인을 한 번 더 읽음)를 부르지 않는다', () => {
  const root = path.join(__dirname, '..', 'src')
  const files = []
  const walk = (d) => { for (const n of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, n.name); if (n.isDirectory()) walk(p); else if (n.name.endsWith('.js')) files.push(p) } }
  walk(root)
  for (const f of files) {
    const text = fs.readFileSync(f, 'utf8').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n')
    assert.ok(!/\.(encryptString|decryptString|isEncryptionAvailable)\s*\(/.test(text), path.relative(root, f))
  }
})

test('서버의 로그인 출처는 본 것을 모두 둔다 — 다시 물어 빈 목록이 와도 줄지 않고, 서버마다 따로', () => inDir((dir) => {
  settings.init(dir, keychain())
  settings.useServer('https://acme.process-gpt.io/lite', ['https://auth.process-gpt.io'])
  settings.noteAuthOrigins('https://acme.process-gpt.io/lite', [])
  assert.deepEqual(settings.get().authOrigins, ['https://auth.process-gpt.io'], '갓 켠 서버가 아직 말하지 않아도')
  settings.noteAuthOrigins('https://acme.process-gpt.io/lite', ['https://auth2.process-gpt.io'])
  assert.deepEqual(settings.get().authOrigins, ['https://auth.process-gpt.io', 'https://auth2.process-gpt.io'])
  // another server: its own; back to the first: what it named before
  settings.useServer('http://localhost:18080', [])
  assert.deepEqual(settings.get().authOrigins, [])
  settings.noteAuthOrigins('https://acme.process-gpt.io/lite', ['https://auth3.process-gpt.io'])
  assert.deepEqual(settings.get().authOrigins, [], '고른 서버가 아닌 서버의 것은 고른 서버의 목록에 들지 않는다')
  settings.useServer('https://acme.process-gpt.io/lite', [])
  assert.deepEqual(settings.get().authOrigins, ['https://auth.process-gpt.io', 'https://auth2.process-gpt.io', 'https://auth3.process-gpt.io'])
  settings.init(dir, keychain())
  assert.equal(settings.get().authOrigins.length, 3, '다시 켜도')
}))

test('서버가 알린 제 주소도 서버마다 모아 둔다 — 줄지 않고, 다시 켜도', () => inDir((dir) => {
  settings.init(dir, keychain())
  settings.useServer('http://localhost:18080', [], ['https://lite-tunnel.example'])
  settings.noteAuthOrigins('http://localhost:18080', [], [])
  assert.deepEqual(settings.get().appOrigins, ['https://lite-tunnel.example'])
  settings.noteAuthOrigins('http://localhost:18080', [], ['http://192.168.0.7:18080'])
  assert.deepEqual(settings.get().appOrigins, ['https://lite-tunnel.example', 'http://192.168.0.7:18080'])
  settings.useServer('https://acme.process-gpt.io/lite', [], [])
  assert.deepEqual(settings.get().appOrigins, [], '다른 서버의 것은 아니다')
  settings.useServer('http://localhost:18080', [], [])
  settings.init(dir, keychain())
  assert.equal(settings.get().appOrigins.length, 2)
}))
