// Builds the full CSS for Codex: skin.css + today's outfit (sprite sheet as data: URL) + mood positions + blink.
// Pure file work, no network. Used by inject.mjs and test-wardrobe.mjs.
import { readFileSync, existsSync } from 'node:fs'
import { resolve, dirname, extname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

export const here = dirname(fileURLToPath(import.meta.url))
const A = 'div:has(> [data-conversation-role="assistant"])'
const U = 'div:has(> [data-user-message-bubble="true"])'

// sheet4x2 columns: 0 neutral, 1 happy, 2 thinking, 3 eyes closed
export const MOOD_X = { neutral: '0%', happy: '33.333333%', thinking: '66.666667%', concerned: '66.666667%' }
export const GESTURES = { none: 'none', nod: 'kit-avatar-nod', tilt: 'kit-avatar-tilt' }

export function loadConfig(file = resolve(here, 'config.json')) {
  return JSON.parse(readFileSync(file, 'utf8'))
}
export function loadCatalog(config) {
  const file = resolve(here, config.catalog)
  const text = readFileSync(file, 'utf8')
  return { catalog: JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)), dir: dirname(file) }
}
export function loadMood() {
  const file = resolve(here, 'mood.json')
  const m = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
  return { ai: m.ai in MOOD_X ? m.ai : 'neutral', user: m.user in MOOD_X ? m.user : 'neutral', gesture: m.gesture in GESTURES ? m.gesture : 'none' }
}

export function localDate(nowMs, offsetHours) {
  return new Date(nowMs + offsetHours * 3600_000).toISOString().slice(0, 10)
}
export function activeOn(set, ymd) {
  return set.kind === 'seasonal' && (set.windows || []).some(w => {
    const d = w.from.length === 5 ? ymd.slice(5) : ymd
    return w.from <= w.to ? d >= w.from && d <= w.to : d >= w.from || d <= w.to
  })
}
/** Same rule as the Claude plugin: a seasonal outfit wins inside its window, otherwise one daily outfit per local date. */
export function chooseOutfit(sets, nowMs, offsetHours) {
  const enabled = sets.filter(s => s.enabled !== false)
  const daily = enabled.filter(s => s.kind !== 'seasonal')
  if (!daily.length) throw new Error('No enabled daily outfit in this collection')
  const ymd = localDate(nowMs, offsetHours)
  const festive = enabled.find(s => activeOn(s, ymd))
  if (festive) return festive
  const day = Math.floor((nowMs + offsetHours * 3600_000) / 86400_000)
  return daily[day % daily.length]
}

const MIME = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' }
const css = s => JSON.stringify(String(s))   // a safe CSS string literal for labels

export function buildCss({ config = loadConfig(), now = Date.now(), mood = loadMood() } = {}) {
  const { catalog, dir } = loadCatalog(config)
  const col = catalog.collections.find(c => c.id === config.collection)
  if (!col || col.layout !== 'sheet4x2') throw new Error(`Collection "${config.collection}" must exist and use layout sheet4x2`)
  const set = chooseOutfit(col.sets, now, config.utcOffsetHours ?? 0)
  const file = resolve(dir, set.file)
  if (relative(dir, file).startsWith('..')) throw new Error('Outfit path must stay inside the wardrobe folder')
  const mime = MIME[extname(file).toLowerCase()]
  if (!mime) throw new Error('Outfit must be .webp, .png or .jpg')
  const sheet = `data:${mime};base64,${readFileSync(file).toString('base64')}`

  const fill = t => t
    .replace(/"\{\{ai\.label\}\}"/g, css(config.ai.label)).replace(/"\{\{user\.label\}\}"/g, css(config.user.label))
    .replace(/\{\{(ai|user)\.(\w+)\}\}/g, (_, who, key) => String(config[who][key]))
    .replace(/\{\{avatarSize\}\}/g, String(config.avatarSize ?? 76))
  const base = fill(readFileSync(resolve(here, 'skin.css'), 'utf8'))

  const ay = config.ai.row ? '100%' : '0%', uy = config.user.row ? '100%' : '0%'
  const ax = MOOD_X[mood.ai], ux = MOOD_X[mood.user]
  // Blink only from the neutral face: the closed-eye frame is drawn to line up with neutral, not with the others.
  const aBlink = ax === '0%' ? '100%' : ax, uBlink = ux === '0%' ? '100%' : ux
  return base + `
/* Today's outfit: ${set.id} */
:root{--kit-outfit-label:${css(set.label)};--kit-outfit-story:${css(set.story || '')};--kit-outfit-source:${css(set.sources?.[0] || '')};}
${A},${U}{position:relative;background-image:url("${sheet}");background-size:0 0;background-repeat:no-repeat}
${A}::before{background-position:${ax} ${ay};animation:kit-ai-blink ${config.ai.blinkSeconds ?? 6.1}s steps(1,end) infinite,${GESTURES[mood.gesture]} 1.3s ease-in-out 1}
${U}::before{background-position:${ux} ${uy};animation:kit-user-blink ${config.user.blinkSeconds ?? 6.7}s steps(1,end) infinite;animation-delay:1.3s}
@keyframes kit-ai-blink{0%,96.9%,100%{background-position:${ax} ${ay}}97%,99.3%{background-position:${aBlink} ${ay}}}
@keyframes kit-user-blink{0%,96.9%,100%{background-position:${ux} ${uy}}97%,99.1%{background-position:${uBlink} ${uy}}}
`
}
