// Golden pocket watch: shows how much of Claude's usage limit is left.
// Data: only the rateLimits Claude itself pushes (session.measure / $.session.usage()). No polling, no extra requests.
// Rules: a missing value is "no reading", never 0; after the reset time it says "waiting for update", never a guessed 100%.

import type { GaugeView } from '../types'
import { CONFIG } from './config'
import type { Locale } from './config'
export type { GaugeView }
export type Limit = GaugeView['limits'][number]

export const WATCH = 30
export const WATCH_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="${WATCH}" height="${WATCH}" viewBox="0 0 32 36" fill="none"><defs><linearGradient id="kitPocketGold" x1="4" y1="3" x2="27" y2="33" gradientUnits="userSpaceOnUse"><stop stop-color="#fff0b5"/><stop offset=".3" stop-color="#e8bd60"/><stop offset=".58" stop-color="#a87328"/><stop offset=".82" stop-color="#f6d780"/><stop offset="1" stop-color="#ba8537"/></linearGradient><radialGradient id="kitPocketFace" cx=".35" cy=".25" r=".85"><stop stop-color="#453424"/><stop offset="1" stop-color="#1b1712"/></radialGradient></defs><path d="M12.5 5.3V4a3.5 3.5 0 0 1 7 0v1.3" stroke="url(#kitPocketGold)" stroke-width="1.8"/><rect x="13" y="4.6" width="6" height="3.5" rx="1.2" fill="url(#kitPocketGold)"/><circle cx="16" cy="20" r="12.2" fill="url(#kitPocketGold)"/><circle cx="16" cy="20" r="10.1" fill="url(#kitPocketFace)" stroke="#ffe5a0" stroke-opacity=".65" stroke-width=".65"/><path d="M16 11.6v1.5M24.4 20h-1.5M16 28.4v-1.5M7.6 20h1.5" stroke="#f2d899" stroke-width="1.3" stroke-linecap="round"/><path d="m10.1 14.1.7.7m11.1-.7-.7.7m.7 11.1-.7-.7m-11.1.7.7-.7" stroke="#d6af62" stroke-width=".8" stroke-linecap="round"/><path d="M16 14.8V20l3.6 2.3" stroke="#fff1b9" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="16" cy="20" r="1.35" fill="#edc367"/><path d="M7.2 14a10.5 10.5 0 0 1 6.5-4.1" stroke="#fff4cf" stroke-opacity=".65" stroke-width=".8" stroke-linecap="round"/></svg>`

type Words = {
  names: Record<string, string>; left: (p: number) => string; pending: string; noReset: string; resetDone: (w: string) => string
  refill: (w: string, l: string) => string; noReading: [string, string]; readAt: (hm: string) => string; old: string
  parts: [string, string, string, string, string]; tonight: string; today: (p: string) => string; tomorrow: (p: string) => string
  mins: (m: number) => string; hrs: (h: number, m: number) => string; days: (d: number) => string; sep: string
}
const WORDS: Record<Locale, Words> = {
  'zh-TW': {
    names: { five_hour: '5 小時額度', seven_day: '本週額度', spend_limit: '花費上限' },
    left: p => `剩 ${p}%`, pending: '待更新', noReset: '重置時間沒給', resetDone: w => `${w} 已重置，等下一次讀數`,
    refill: (w, l) => `${w} 補滿（${l}）`, noReading: ['還沒有讀數', '回一句話之後 Claude 才會報用量'],
    readAt: hm => `讀數時間 ${hm}`, old: '（有點舊了）', parts: ['凌晨', '早上', '中午', '下午', '晚上'],
    tonight: '今晚', today: p => `今天${p}`, tomorrow: p => `明天${p}`,
    mins: m => `${m} 分鐘後`, hrs: (h, m) => `${h} 小時 ${m} 分後`, days: d => `${d} 天後`, sep: '｜',
  },
  ja: {
    names: { five_hour: '5時間枠', seven_day: '週間枠', spend_limit: '利用上限' },
    left: p => `残り ${p}%`, pending: '更新待ち', noReset: 'リセット時刻なし', resetDone: w => `${w} にリセット済み、次の読み取り待ち`,
    refill: (w, l) => `${w} に回復（${l}）`, noReading: ['まだ読み取りなし', '一度返信すると Claude が使用量を知らせます'],
    readAt: hm => `読み取り ${hm}`, old: '（少し古い）', parts: ['深夜', '朝', '昼', '午後', '夜'],
    tonight: '今夜', today: p => `今日の${p}`, tomorrow: p => `明日の${p}`,
    mins: m => `${m} 分後`, hrs: (h, m) => `${h} 時間 ${m} 分後`, days: d => `${d} 日後`, sep: '｜',
  },
  en: {
    names: { five_hour: '5-hour limit', seven_day: 'Weekly limit', spend_limit: 'Spend limit' },
    left: p => `${p}% left`, pending: 'waiting for update', noReset: 'no reset time given', resetDone: w => `reset at ${w}; waiting for next reading`,
    refill: (w, l) => `refills ${w} (${l})`, noReading: ['No reading yet', 'Claude reports usage after a reply'],
    readAt: hm => `read at ${hm}`, old: ' (a bit old)', parts: ['night', 'morning', 'noon', 'afternoon', 'evening'],
    tonight: 'tonight', today: p => `today ${p}`, tomorrow: p => `tomorrow ${p}`,
    mins: m => `in ${m} min`, hrs: (h, m) => `in ${h} h ${m} min`, days: d => `in ${d} days`, sep: ' | ',
  },
}
const W = () => WORDS[CONFIG.locale] ?? WORDS.en
const TZ = () => CONFIG.utcOffsetHours * 3600_000
const pad = (n: number) => String(n).padStart(2, '0')

// "今晚 23:57" / "明日の朝 07:27" / "11/28 afternoon 14:00"
export function whenLabel(resetMs: number, nowMs: number): string {
  const w = W()
  const r = new Date(resetMs + TZ()), n = new Date(nowMs + TZ())
  const day = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
  const diff = Math.round((day(r) - day(n)) / 86400_000)
  const h = r.getUTCHours()
  const part = w.parts[h < 5 ? 0 : h < 11 ? 1 : h < 13 ? 2 : h < 18 ? 3 : 4]
  const hm = `${pad(h)}:${pad(r.getUTCMinutes())}`
  if (diff === 0) return h >= 18 ? `${w.tonight} ${hm}` : `${w.today(part)} ${hm}`
  if (diff === 1) return `${w.tomorrow(part)} ${hm}`
  const md = `${r.getUTCMonth() + 1}/${r.getUTCDate()}`
  return r.getUTCFullYear() === n.getUTCFullYear() ? `${md} ${part} ${hm}` : `${r.getUTCFullYear()}/${md} ${part} ${hm}`
}

function left(ms: number): string {
  const w = W()
  const m = Math.max(0, Math.round(ms / 60000))
  if (m < 60) return w.mins(m)
  const h = Math.floor(m / 60)
  if (h < 48) return w.hrs(h, m % 60)
  return w.days(Math.round(h / 24))
}

// Hover card: one big + one small line per limit window
export function gaugeLines(v: GaugeView | null, nowMs: number): { big: string; small: string }[] {
  const w = W()
  if (!v || !v.limits.length) return [{ big: w.noReading[0], small: w.noReading[1] }]
  const order = ['five_hour', 'seven_day', 'spend_limit']
  const rank = (k: string) => (order.indexOf(k) < 0 ? 9 : order.indexOf(k))
  const ls = [...v.limits].sort((a, b) => rank(a.kind) - rank(b.kind))
  return ls.map(l => {
    const name = w.names[l.kind] ?? l.kind
    const remain = Math.max(0, Math.min(100, Math.round((100 - l.percentUsed) * 10) / 10))
    const t = l.resetsAt ? Date.parse(l.resetsAt) : NaN
    if (Number.isNaN(t)) return { big: `${name} ${w.left(remain)}`, small: w.noReset }
    if (t <= nowMs) return { big: `${name} ${w.pending}`, small: w.resetDone(whenLabel(t, nowMs)) }
    return { big: `${name} ${w.left(remain)}`, small: w.refill(whenLabel(t, nowMs), left(t - nowMs)) }
  })
}

export function observedLine(v: GaugeView | null, nowMs: number): string {
  if (!v?.observedAt) return ''
  const d = new Date(v.observedAt + TZ())
  return W().readAt(`${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`) + (nowMs - v.observedAt > 3 * 3600_000 ? W().old : '')
}

// Small text next to the watch: the 5-hour window (or the first one)
export function gaugeShort(v: GaugeView | null, nowMs: number): string {
  if (!v || !v.limits.length) return ''
  const l = v.limits.find(x => x.kind === 'five_hour') ?? v.limits[0]
  if (!l) return ''
  const t = l.resetsAt ? Date.parse(l.resetsAt) : NaN
  if (!Number.isNaN(t) && t <= nowMs) return W().pending
  return W().left(Math.max(0, Math.min(100, Math.round(100 - l.percentUsed))))
}

// Terminal: no Svg, no hover -> one line of text
export function gaugeText(v: GaugeView | null, nowMs: number): string {
  return '🕰️ ' + gaugeLines(v, nowMs).map(l => l.big).join(W().sep)
}
