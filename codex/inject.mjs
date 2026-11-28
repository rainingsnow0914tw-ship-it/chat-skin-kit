// chat-skin-kit for the Codex desktop app — injects the skin into Codex windows over the local
// Chrome DevTools Protocol (CDP) port. UNOFFICIAL: needs Codex started with --remote-debugging-port
// (see launch-codex-skinned.ps1); an app update can break it. Needs Node 22+ (built-in fetch/WebSocket).
//
//   node inject.mjs                 apply once
//   node inject.mjs --watch         keep checking every 5 s; re-apply when missing or changed; exits when the app is gone
//   node inject.mjs --status        read-only check of each Codex window
//   node inject.mjs --print-css     print the CSS that would be injected (no network)
//   node inject.mjs --mood happy [--user-mood neutral] [--gesture nod|tilt|none]
//                                   file-only: writes mood.json (neutral|happy|thinking|concerned); --watch applies it
import { readFileSync, writeFileSync, renameSync } from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { buildCss, loadConfig, here, MOOD_X, GESTURES } from './wardrobe.mjs'

const args = process.argv.slice(2)
const has = f => args.includes(f)
const opt = (name, fallback) => { const i = args.indexOf(name); return i < 0 ? fallback : args[i + 1] }
const config = loadConfig()

if (has('--mood')) {
  const m = { ai: opt('--mood', 'neutral'), user: opt('--user-mood', 'neutral'), gesture: opt('--gesture', 'none') }
  if (!(m.ai in MOOD_X) || !(m.user in MOOD_X) || !(m.gesture in GESTURES)) {
    console.error('Mood must be neutral|happy|thinking|concerned and gesture none|nod|tilt; nothing changed.')
    process.exit(2)
  }
  const file = resolve(here, 'mood.json')
  writeFileSync(file + '.tmp', JSON.stringify(m, null, 2)); renameSync(file + '.tmp', file)
  console.log(JSON.stringify({ fileUpdated: true, ...m, applied: null, note: 'File only. A running --watch applies it within 5 s; check with --status.' }))
  process.exit(0)
}
if (has('--print-css')) { process.stdout.write(buildCss({ config })); process.exit(0) }

const PORT = config.debugPort ?? 9333
const STYLE_ID = 'chat-skin-kit-style'
const story = readFileSync(resolve(here, 'outfit-story.js'), 'utf8')
const hash = s => createHash('sha256').update(s).digest('hex').slice(0, 16)
const statusExpr = `(() => ({ stylePresent: !!document.getElementById('${STYLE_ID}'), revision: document.getElementById('${STYLE_ID}')?.dataset.rev || null, story: !!window.__kitOutfitStory, users: document.querySelectorAll('[data-user-message-bubble="true"]').length, assistants: document.querySelectorAll('[data-conversation-role="assistant"]').length }))()`
const applyExpr = (css, rev) => `(() => { let s = document.getElementById('${STYLE_ID}'); if (!s) { s = document.createElement('style'); s.id = '${STYLE_ID}'; document.head.appendChild(s) } s.textContent = ${JSON.stringify(css)}; s.dataset.rev = ${JSON.stringify(rev)} })()`

async function evaluate(page, expression) {
  const ws = new WebSocket(page.webSocketDebuggerUrl)
  try {
    return await new Promise((ok, fail) => {
      const timer = setTimeout(() => done(new Error('Renderer response timed out')), 4000)
      const done = (e, v) => { clearTimeout(timer); e ? fail(e) : ok(v) }
      ws.addEventListener('error', () => done(new Error('Renderer connection failed')), { once: true })
      ws.addEventListener('open', () => ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, returnByValue: true } })), { once: true })
      ws.addEventListener('message', m => {
        const d = JSON.parse(m.data); if (d.id !== 1) return
        if (d.error || d.result?.exceptionDetails) done(new Error(JSON.stringify(d.error || d.result.exceptionDetails)))
        else done(null, d.result?.result?.value)
      })
    })
  } finally { ws.close() }
}

async function chatPages() {
  const r = await fetch(`http://127.0.0.1:${PORT}/json`, { signal: AbortSignal.timeout(2000) })
  if (!r.ok) throw new Error('Debug endpoint HTTP ' + r.status)
  // Codex chat windows are app://-/index.html (main) and app://-/detached-window.html (pop-out)
  return (await r.json()).filter(t => t.type === 'page' && /^app:\/\/-\/(index|detached-window)\.html/.test(t.url))
}

async function once() {
  const pages = await chatPages()
  if (!pages.length) { const e = new Error('Debug port is up but no Codex chat window yet'); e.alive = true; throw e }
  const results = []
  if (has('--status')) {
    for (const p of pages) results.push({ url: p.url, ...(await evaluate(p, statusExpr)) })
    return results
  }
  const css = buildCss({ config }), rev = hash(css)
  for (const p of pages) {
    const st = await evaluate(p, statusExpr)
    const patches = []
    if (st?.revision !== rev) patches.push(applyExpr(css, rev))          // the big CSS travels only when it changed or vanished
    if (config.outfitStory !== false && !st?.story) patches.push(story)
    if (patches.length) await evaluate(p, patches.join(';'))
    results.push({ url: p.url, applied: patches.length > 0, ...(await evaluate(p, statusExpr)) })
  }
  return results
}

if (!has('--watch')) {
  try { console.log(JSON.stringify({ connected: true, pages: await once() })) }
  catch (e) {
    console.error(JSON.stringify({ connected: false, error: e.message, cause: e.cause?.code, hint: `Is Codex running with --remote-debugging-port=${PORT}? Use launch-codex-skinned.ps1.` }))
    process.exitCode = 1
  }
} else {
  let misses = 0, last = ''
  const startDeadline = Date.now() + 180_000
  let attached = false
  while ((!attached && Date.now() < startDeadline) || misses < 12) {     // ~1 minute without the app = quit
    try { await once(); attached = true; misses = 0; last = '' }
    catch (e) { misses = e.alive ? 0 : misses + 1; if (e.message !== last) console.error(JSON.stringify({ watcher: 'retrying', error: e.message })); last = e.message }
    await new Promise(r => setTimeout(r, 5000))
  }
}
