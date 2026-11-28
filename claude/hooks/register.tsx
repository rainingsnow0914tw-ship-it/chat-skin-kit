// chat-skin-kit for the Claude desktop app
// You on the right (colored bubble + avatar), the AI on the left (blinking avatar + name tag + Markdown),
// a daily-changing wardrobe, mood faces, a golden usage pocket watch, and short UI sounds.
// Settings: config.ts. Pictures: avatar-ai.ts / avatar-user.ts (generated, see tools/build_claude_avatars.py).
import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import { CONFIG } from './config'
import type { Mood } from './config'
import type { Outfit, Face } from './avatar-types'
import { AI_OUTFITS, AI_MOODS } from './avatar-ai'
import { USER_OUTFITS } from './avatar-user'
import { SOUND } from './sound'
import { WATCH, WATCH_SVG, gaugeLines, gaugeShort, gaugeText, observedLine } from './gauge'
import type { GaugeView, Limit } from './gauge'

const AVATAR = CONFIG.avatarSize

// ---------- pocket watch state ----------
const gauge = atom({ plugin: 'chat-skin-kit', key: 'gauge' } as const, { limits: [], observedAt: null } as GaugeView)
async function saveGauge($: any, rateLimits: Limit[] | undefined) {
  if (!rateLimits || !rateLimits.length) return      // empty = no reading yet (not 0); keep the last one
  const now = await $.clock.now()
  const limits = rateLimits.map(l => ({ kind: l.kind, percentUsed: l.percentUsed, resetsAt: l.resetsAt }))
  await update($, gauge, () => ({ limits, observedAt: now }))
}

// ---------- wardrobe: one daily outfit per local date; seasonal outfits win inside their windows ----------
const localMs = (nowMs: number) => nowMs + CONFIG.utcOffsetHours * 3600_000
const inWindow = (o: Outfit, ymd: string) => (o.windows ?? []).some(w => {
  const d = w.from.length === 5 ? ymd.slice(5) : ymd
  return w.from <= w.to ? d >= w.from && d <= w.to : d >= w.from || d <= w.to   // e.g. 12-29 … 01-03
})
export function outfitFor(list: Outfit[], nowMs: number): Outfit {
  const local = localMs(nowMs)
  const ymd = new Date(local).toISOString().slice(0, 10)
  const festive = list.find(o => o.kind === 'seasonal' && inWindow(o, ymd))
  if (festive) return festive
  const daily = list.filter(o => o.kind !== 'seasonal')
  return daily[Math.floor(local / 86400_000) % daily.length] ?? list[0]!
}
async function todayOutfit($: any, list: Outfit[]): Promise<Outfit> {
  try { return outfitFor(list, await $.clock.now()) } catch { return list.find(o => o.kind !== 'seasonal') ?? list[0]! }
}

// ---------- moods ----------
// The AI may pick a face by STARTING a reply with <!--face:happy--> (neutral|happy|think|tease|care).
// The marker is removed before drawing. Otherwise keywords from config.ts decide.
const FACE_MARK = /<!--\s*face\s*:\s*(neutral|listen|happy|think|tease|care)\s*-->\s*/
export const stripFace = (text: string) => text.replace(new RegExp(FACE_MARK.source, 'g'), '')
export type FaceChoice = Mood | 'neutral'
export function moodFor(text: string): FaceChoice {
  const picked = text.match(FACE_MARK)
  if (picked) return picked[1] === 'listen' ? 'neutral' : picked[1] as FaceChoice
  for (const m of ['care', 'tease', 'happy', 'think'] as Mood[]) {
    if ((CONFIG.moodKeywords[m] ?? []).some(w => text.includes(w))) return m
  }
  return 'neutral'
}

// ---------- avatar SVG: round frame + blink (SMIL) + one short "talk" flash ----------
// Plain image mode on purpose: Svg isInteractive blocks data: images (verified), so we never set it.
function faceSvg(f: Face, ring: string, inner: string, seed: number, dur: number) {
  const begin = (seed % 30) / 10      // stagger blinks so the whole screen doesn't blink at once
  const img = (b64: string, extra = '') => `<image href="data:image/jpeg;base64,${b64}" xlink:href="data:image/jpeg;base64,${b64}" width="96" height="96"${extra}`
  const talk = f.talk ? `${img(f.talk, ' opacity="0"')}>
<animate attributeName="opacity" calcMode="discrete" values="0;1;0;1;0;0" keyTimes="0;.12;.19;.24;.32;1" dur="1.8s" begin="0s" repeatCount="1"/>
</image>` : ''
  const shut = f.shut ? `${img(f.shut, ' opacity="0"')}>
<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.94;0.95;0.98;1" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/>
</image>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 96 96" width="${AVATAR}" height="${AVATAR}">
<defs><clipPath id="c"><circle cx="48" cy="48" r="46"/></clipPath></defs>
<circle cx="48" cy="48" r="48" fill="${ring}"/>
<g clip-path="url(#c)">
<circle cx="48" cy="48" r="46" fill="${inner}"/>
<g transform="translate(4.8 4.8) scale(0.9)" clip-path="url(#c)">
${img(f.open)}/>
${shut}
${talk}
</g>
</g>
<circle cx="48" cy="48" r="46" fill="none" stroke="${ring}" stroke-width="3"/>
</svg>`
}
/** Face for the AI: a mood face (per-outfit first, then the shared mood set), else today's outfit. */
export function aiFace(mood: FaceChoice, outfit: Outfit): Face {
  if (mood === 'neutral') return outfit
  return outfit.moods?.[mood] ?? AI_MOODS[mood] ?? outfit
}
export const aiSvg = (mood: FaceChoice, seed: number, outfit: Outfit) =>
  faceSvg(aiFace(mood, outfit), CONFIG.ai.ring, CONFIG.ai.inner, seed, CONFIG.ai.blinkSeconds)
export const userSvg = (seed: number, outfit: Outfit) =>
  faceSvg(outfit, CONFIG.user.ring, CONFIG.user.inner, seed, CONFIG.user.blinkSeconds)

// Messages the desktop app sends for you are not always origin 'composer' (often 'human' / 'sdk'),
// so we list who is NOT you instead.
const NOT_USER = new Set(CONFIG.notUserOrigins)
const isUser = (p: any) => !p.task && !p.from && !NOT_USER.has(p.origin?.kind)

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    if (CONFIG.sound.enabled) {
      try {
        const r = await $.theme.set({ sound: SOUND })
        // requestId = stored and applied when a window attaches; only a visible window that truly failed gets a toast
        if (!r.isDrawn && !r.requestId && (e as any).surface) $.ui.toast(`🔇 chat-skin-kit sound not attached: ${r.reason}`, { timeoutMs: 15000 })
      } catch (err) {
        if ((e as any).surface) $.ui.toast(`🔇 chat-skin-kit sound refused: ${String((err as Error)?.message ?? err).slice(0, 160)}`, { timeoutMs: 15000 })
      }
    }
    if (CONFIG.gauge.enabled) {
      try { await saveGauge($, (await $.session.usage()).rateLimits) } catch { /* no reading yet; wait for session.measure */ }
    }
    return started
  })

  on('session.measure', async ($, e, next) => {
    if (CONFIG.gauge.enabled) { try { await saveGauge($, e.rateLimits) } catch { /* try next time */ } }
    return next(e)
  })

  // Pocket watch above the prompt. The card opens on hover (drawn by the app itself, no code runs).
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || !CONFIG.gauge.enabled) return next(e)
    const g = await read($, gauge)
    if (!g || !g.limits.length) return next(e)
    const { Box, Text, Svg } = $.ui.resolve(e) as any
    const desktop = Svg && e.surface !== 'terminal'
    const gold = CONFIG.gauge.color
    const now = await $.clock.now()
    const lines = gaugeLines(g, now)
    const seen = observedLine(g, now)
    if (!desktop) return <Text color={gold}>{gaugeText(g, now)}</Text>
    return (
      <Box key="kit-gauge" flexDirection="row" alignItems="center" gap={1}>
        <Svg source={WATCH_SVG} alt={lines.map(l => `${l.big}, ${l.small}`).join('; ')} width={WATCH} height={WATCH} />
        <Text color={gold}>{gaugeShort(g, now)}</Text>
        <Box display="none" hover={{ display: 'flex' }} flexDirection="column" borderStyle="round" borderColor={gold} paddingX={1}>
          {lines.map((l, i) => (
            <Box key={`g${i}`} flexDirection="column">
              <Text bold color={gold}>{l.big}</Text>
              <Text dimColor>{l.small}</Text>
            </Box>
          ))}
          {seen ? <Text dimColor>{seen}</Text> : null}
        </Box>
      </Box>
    )
  })

  on('ui.render', { component: 'UserMessage' }, async ($, e, next) => {
    if (!isUser(e.props)) return next(e)
    const { Box, Text, Svg } = $.ui.resolve(e) as any
    const desktop = Svg && e.surface !== 'terminal'
    const u = CONFIG.user
    const outfit = desktop ? await todayOutfit($, USER_OUTFITS) : null
    return (
      <Box flexDirection="row" justifyContent="flex-end" alignItems="flex-start" gap={1}>
        <Box flexDirection="column" alignItems="flex-end">
          <Text bold color={u.nameColor}>{u.label}</Text>
          <Box flexDirection="column" backgroundColor={u.bubbleBg} paddingX={1}>
            <Text color={u.bubbleFg} backgroundColor={u.bubbleBg}>{e.props.text}</Text>
          </Box>
        </Box>
        {outfit
          ? <Svg source={userSvg((e.props.text ?? '').length, outfit)} alt={`${u.alt} · ${outfit.label}`} width={AVATAR} height={AVATAR} />
          : <Text bold color={u.nameColor}>{u.emoji}</Text>}
      </Box>
    )
  })

  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    if (e.props.isSummary) return next(e)   // tool summary rows stay as they are
    const { Box, Text, Markdown, Svg } = $.ui.resolve(e) as any
    const desktop = Svg && e.surface !== 'terminal'
    const a = CONFIG.ai
    const text = e.props.text ?? ''
    const first = e.props.isFirstOfReply
    let avatar: any = null
    if (first) {
      if (desktop) {
        const mood = moodFor(text)
        const outfit = await todayOutfit($, AI_OUTFITS)
        const alt = mood === 'neutral' ? `${a.alt} · ${outfit.label}` : `${a.alt} · ${CONFIG.moodNames[mood]}`
        avatar = <Svg source={aiSvg(mood, text.length, outfit)} alt={alt} width={AVATAR} height={AVATAR} />
      } else avatar = <Text bold color={a.nameColor}>{a.emoji}</Text>
    } else avatar = desktop ? <Box width={AVATAR} /> : <Text>  </Text>
    return (
      <Box flexDirection="row" alignItems="flex-start" gap={1}>
        {avatar}
        <Box flexDirection="column">
          {first ? <Text bold color={a.nameColor}>{a.label}</Text> : null}
          <Markdown text={stripFace(text)} />
        </Box>
      </Box>
    )
  })
}
