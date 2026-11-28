// Run: claude plugin test <this plugin folder>   (see README for which claude.exe)
import { test, expect } from 'claude-code/testing'
import { moodFor, outfitFor, aiSvg, aiFace } from './register'
import { CONFIG } from './config'
import { SOUND } from './sound'
import { AI_OUTFITS, AI_MOODS } from './avatar-ai'
import { USER_OUTFITS } from './avatar-user'
import { gaugeShort, whenLabel } from './gauge'

const P = 'chat-skin-kit'
const U = CONFIG.user, A = CONFIG.ai

for (const surface of ['desktop', 'terminal'] as const) {
  test(`${surface}: user message on the right, colored bubble, name tag`, async $ => {
    const ui = await $.ui.mount({ plugin: P, surface, component: 'UserMessage', props: { text: 'change colors?', origin: { kind: 'composer' }, isExpanded: true } } as any)
    const tree = JSON.stringify(await ui.drawn())
    expect(tree).toContain(U.bubbleBg)
    expect(tree).toContain(U.bubbleFg)
    expect(tree).toContain('flex-end')
    expect(tree).toContain(U.label)
    expect(tree).not.toContain('borderStyle')
    expect(tree).toContain('change colors?')
  })

  test(`${surface}: AI on the left with name tag and Markdown`, async $ => {
    const ui = await $.ui.mount({ plugin: P, surface, component: 'AssistantMessage', props: { text: '**ok**', isFirstOfReply: true } } as any)
    const tree = JSON.stringify(await ui.drawn())
    expect(tree).not.toContain('borderStyle')
    expect(tree).toContain('Markdown')
    expect(tree).toContain(A.label)
  })
}

test('terminal: no avatar picture, emoji instead', async $ => {
  const ui = await $.ui.mount({ plugin: P, surface: 'terminal', component: 'AssistantMessage', props: { text: 'hi', isFirstOfReply: true } } as any)
  const tree = JSON.stringify(await ui.drawn())
  expect(tree).not.toContain('data:image/jpeg')
  expect(tree).toContain(A.emoji)
})

test('background notices are not colored as you', async ($, on) => {
  on('ui.render', () => ({ type: 'Text', props: {}, children: ['engine'] }) as any)
  const ui = await $.ui.mount({ plugin: P, surface: 'desktop', component: 'UserMessage', props: { text: 'task done', origin: { kind: 'task-notification' }, isExpanded: true } } as any)
  expect(JSON.stringify(await ui.drawn())).not.toContain(U.bubbleBg)
})

test('desktop app origins (not composer) still count as you', async $ => {
  for (const kind of ['unclassified', 'sdk', 'human']) {
    const ui = await $.ui.mount({ plugin: P, surface: 'desktop', component: 'UserMessage', props: { text: 'hello', origin: { kind }, isExpanded: true } } as any)
    expect(JSON.stringify(await ui.drawn())).toContain(U.bubbleBg)
  }
})

test('messages from other sessions are not colored', async ($, on) => {
  on('ui.render', () => ({ type: 'Text', props: {}, children: ['engine'] }) as any)
  const ui = await $.ui.mount({ plugin: P, surface: 'desktop', component: 'UserMessage', props: { text: 'reply from another session', origin: { kind: 'peer-send-message' }, from: { name: 'other' }, isExpanded: true } } as any)
  expect(JSON.stringify(await ui.drawn())).not.toContain(U.bubbleBg)
})

test('desktop: both sides have blinking avatars in plain image mode, at the configured size', async $ => {
  const a = JSON.stringify(await (await $.ui.mount({ plugin: P, surface: 'desktop', component: 'AssistantMessage', props: { text: 'hi', isFirstOfReply: true } } as any)).drawn())
  const u = JSON.stringify(await (await $.ui.mount({ plugin: P, surface: 'desktop', component: 'UserMessage', props: { text: 'hi', origin: { kind: 'composer' }, isExpanded: true } } as any)).drawn())
  for (const tree of [a, u]) {
    expect(tree).toContain('<svg')
    expect(tree).toContain('<animate')
    expect(tree).toContain('data:image/jpeg;base64,')
    expect(tree).not.toContain('isInteractive')   // isInteractive blocks data: images
    expect(tree).toContain(`width=\\"${CONFIG.avatarSize}\\"`)
  }
})

test('mood keywords', () => {
  expect(moodFor('哈哈成功了 🎉')).toBe('happy')
  expect(moodFor('我先去查一下 🔍')).toBe('think')
  expect(moodFor('晚安')).toBe('neutral')
  expect(['好耶', '我來整理日記', '偷偷吐槽🤭', '工作辛苦了，抱抱'].map(moodFor)).toEqual(['happy', 'think', 'tease', 'care'])
})

test('AI can choose its face with a hidden marker at the start', async $ => {
  expect(moodFor('<!--face:care-->我去查一下')).toBe('care')
  expect(moodFor('<!-- face : tease -->ok')).toBe('tease')
  expect(moodFor('<!--face:neutral-->哈哈')).toBe('neutral')
  const ui = await $.ui.mount({ plugin: P, surface: 'desktop', component: 'AssistantMessage', props: { text: '<!--face:happy-->good morning', isFirstOfReply: true } } as any)
  const tree = JSON.stringify(await ui.drawn())
  expect(tree).toContain('good morning')
  expect(tree).not.toContain('face:happy')
})

test('each mood draws a different face', () => {
  const o = AI_OUTFITS[0]!
  const faces = (['neutral', 'happy', 'think', 'tease', 'care'] as const).map(m => aiSvg(m, 0, o))
  const expected = 1 + (['happy', 'think', 'tease', 'care'] as const).filter(m => o.moods?.[m] ?? AI_MOODS[m]).length
  expect(new Set(faces).size).toBe(expected)
  expect(aiFace('neutral', o)).toBe(o)
})

// ---- wardrobe ----
const noon = (ymd: string) => Date.parse(ymd + 'T12:00:00Z') - CONFIG.utcOffsetHours * 3600_000   // local noon
const daily = (list: typeof AI_OUTFITS) => list.filter(o => o.kind !== 'seasonal').length

test('wardrobe: same outfit all day, changes next day, daily list cycles fully', () => {
  for (const list of [AI_OUTFITS, USER_OUTFITS]) {
    const lastMinute = Date.parse('2026-11-06T23:59:00Z') - CONFIG.utcOffsetHours * 3600_000
    expect(outfitFor(list, noon('2026-11-06')).id).toBe(outfitFor(list, lastMinute).id)
    if (daily(list) > 1) expect(outfitFor(list, noon('2026-11-06')).id).not.toBe(outfitFor(list, noon('2026-11-07')).id)
    const ids = new Set<string>()
    for (let d = 0; d < daily(list); d++) ids.add(outfitFor(list, noon('2026-03-01') + d * 86400_000).id)   // March: no example festival
    expect(ids.size).toBe(daily(list))
  }
})

test('wardrobe: seasonal outfits win inside their windows (also across New Year)', () => {
  for (const o of USER_OUTFITS.filter(x => x.kind === 'seasonal')) {
    const w = o.windows[0]!
    const ymd = w.from.length === 5 ? `2027-${w.from}` : w.from
    expect(outfitFor(USER_OUTFITS, noon(ymd)).kind).toBe('seasonal')
  }
  const wrap = USER_OUTFITS.find(o => o.windows.some(w => w.from.length === 5 && w.from > w.to))
  if (wrap) expect(outfitFor(USER_OUTFITS, noon('2027-01-01')).id).toBe(wrap.id)
})

test('desktop: user avatar wears today\'s outfit; alt text names it', async ($, on) => {
  const seasonal = USER_OUTFITS.find(o => o.kind === 'seasonal' && o.windows[0]?.from.length === 5)
  const ymd = seasonal ? `2026-${seasonal.windows[0]!.from}` : '2026-03-01'
  on('clock.now', () => ({ value: noon(ymd) }))
  const u = await $.ui.mount({ plugin: P, surface: 'desktop', component: 'UserMessage', props: { text: 'hi', origin: { kind: 'composer' }, isExpanded: true } } as any)
  const tree = JSON.stringify(await u.drawn())
  expect(tree).toContain(`${U.alt} · ${outfitFor(USER_OUTFITS, noon(ymd)).label}`)
})

// ---- sound ----
test('every sound number is inside the range the app accepts (out of range = whole theme refused)', () => {
  const inR = (v: number | undefined, lo: number, hi: number) => v === undefined || (v >= lo && v <= hi)
  for (const cue of Object.values(SOUND.cues ?? {})) {
    expect(inR(cue!.reverb, 0, 1)).toBe(true)
    for (const l of cue!.layers as any[]) {
      expect(inR(l.gain, 0, 1)).toBe(true)
      expect(inR(l.attack, 0.002, 2)).toBe(true)
      expect(inR(l.release, 0.01, 4)).toBe(true)
      expect(inR(l.step, 0, 2)).toBe(true)
      if (l.notes) expect(l.notes.length >= 1 && l.notes.length <= 16).toBe(true)
      if (l.filter) expect(inR(l.filter.hz, 20, 10000) && inR(l.filter.to, 20, 10000)).toBe(true)
    }
  }
  expect(SOUND.ambience).toBeUndefined()
})

// ---- pocket watch ----
const NOW = Date.UTC(2026, 9, 29, 3, 0, 0)
const H = 3600_000
const BAND = { plugin: P, component: 'AbovePrompt', props: { hasSurvey: false, isWorking: false, maxRows: 20, bodyColumns: 80, scroll: { offset: 0, bodyRows: 20 }, view: {} } } as any
async function startWithUsage($: any, on: any, rateLimits: any[]) {
  on('clock.now', () => ({ value: NOW }))
  on('session.usage', () => ({ value: { startedAt: NOW, context: {}, rateLimits } }))
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
}

test('watch: reading -> gold watch + percent; the card is hidden until hover', async ($, on) => {
  await startWithUsage($, on, [
    { kind: 'five_hour', percentUsed: 28, resetsAt: new Date(NOW + 2 * H).toISOString() },
    { kind: 'seven_day', percentUsed: 61.5, resetsAt: new Date(NOW + 50 * H).toISOString() },
  ])
  const d = JSON.stringify(await (await $.ui.mount({ ...BAND, surface: 'desktop' })).drawn())
  expect(d).toContain('kitPocketGold')
  expect(d).toContain('72')
  expect(d).toContain('38.5')
  expect(d).toContain('"display":"none"')
  expect(d).toContain('"hover"')
})

test('watch: terminal gets one line of text', async ($, on) => {
  await startWithUsage($, on, [{ kind: 'five_hour', percentUsed: 10, resetsAt: new Date(NOW + H).toISOString() }])
  const d = JSON.stringify(await (await $.ui.mount({ ...BAND, surface: 'terminal' })).drawn())
  expect(d).toContain('🕰️')
  expect(d).toContain('90')
})

test('watch: no reading -> nothing drawn (not 0%)', async ($, on) => {
  on('ui.render', () => ({ type: 'Text', props: {}, children: ['engine'] }) as any)
  await startWithUsage($, on, [])
  const d = JSON.stringify(await (await $.ui.mount({ ...BAND, surface: 'desktop' })).drawn())
  expect(d).not.toContain('kitPocketGold')
  expect(d).not.toContain('0%')
})

test('watch: after reset time says "waiting", never a guessed 100%', () => {
  const v = { limits: [{ kind: 'five_hour', percentUsed: 80, resetsAt: new Date(NOW - 60_000).toISOString() }], observedAt: NOW - H }
  expect(gaugeShort(v, NOW)).not.toContain('100')
  expect(gaugeShort(v, NOW)).not.toContain('20')
})

test('watch: reset times are concrete local clock times', () => {
  const noonLocal = Date.parse('2026-11-26T12:00:00Z') - CONFIG.utcOffsetHours * H
  expect(whenLabel(noonLocal + 11 * H + 57 * 60_000, noonLocal)).toContain('23:57')
  expect(whenLabel(noonLocal + 19 * H + 27 * 60_000, noonLocal)).toContain('07:27')
  expect(whenLabel(noonLocal + 50 * H, noonLocal)).toContain('11/28')
})
