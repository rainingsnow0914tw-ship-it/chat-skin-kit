// Offline tests for the Codex side (no app, no network):  node --test codex/test-wardrobe.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chooseOutfit, buildCss, loadConfig, loadCatalog } from './wardrobe.mjs'

const config = loadConfig()
const { catalog } = loadCatalog(config)
const col = catalog.collections.find(c => c.id === config.collection)
const at = ymd => Date.parse(ymd + 'T12:00:00Z') - config.utcOffsetHours * 3600_000

test('collection exists and is a 4x2 sheet set', () => {
  assert.ok(col); assert.equal(col.layout, 'sheet4x2')
})

test('same outfit all day; daily outfits cycle; candidates (enabled:false) never worn', () => {
  const daily = col.sets.filter(s => s.enabled !== false && s.kind !== 'seasonal')
  const ids = new Set()
  for (let d = 0; d < daily.length; d++) ids.add(chooseOutfit(col.sets, at('2027-03-01') + d * 86400_000, config.utcOffsetHours).id)
  assert.equal(ids.size, daily.length)
  for (const s of col.sets.filter(s => s.enabled === false)) assert.ok(!ids.has(s.id))
  const morning = Date.parse('2027-03-01T00:01:00Z') - config.utcOffsetHours * 3600_000
  assert.equal(chooseOutfit(col.sets, morning, config.utcOffsetHours).id, chooseOutfit(col.sets, at('2027-03-01'), config.utcOffsetHours).id)
})

test('seasonal outfits win inside their window, including across New Year', () => {
  const wrap = col.sets.find(s => s.kind === 'seasonal' && s.enabled !== false && (s.windows || []).some(w => w.from.length === 5 && w.from > w.to))
  if (wrap) assert.equal(chooseOutfit(col.sets, at('2027-01-01'), config.utcOffsetHours).id, wrap.id)
  const xmas = col.sets.find(s => s.id === 'christmas')
  if (xmas) assert.equal(chooseOutfit(col.sets, at('2026-12-24'), config.utcOffsetHours).id, 'christmas')
})

test('CSS: names, rings, sheet on the parent, blink from neutral only', () => {
  const css = buildCss({ config, now: at('2027-03-01'), mood: { ai: 'happy', user: 'neutral', gesture: 'nod' } })
  assert.ok(!css.includes('{{'), 'all template slots filled')
  assert.ok(css.includes(JSON.stringify(config.ai.label)))
  assert.ok(css.includes(JSON.stringify(config.user.label)))
  assert.ok(css.includes(config.ai.ring) && css.includes(config.user.ring))
  assert.match(css, /background-image:url\("data:image\/(webp|png|jpeg);base64,/)
  assert.ok(css.includes('background-image: inherit'))
  assert.ok(css.includes('97%,99.3%{background-position:33.333333% 0%}'), 'happy face does not swap to the closed-eye frame')
  assert.ok(css.includes('97%,99.1%{background-position:100% 100%}'), 'neutral user blinks to column 4')
  assert.ok(css.includes('kit-avatar-nod 1.3s'))
})
