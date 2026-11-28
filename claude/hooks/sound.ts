// Short UI sounds. The desktop app synthesizes them from these numbers (no audio files).
// They only play after you click the 🔊 speaker in the chat title bar — and only on app versions that show it.
// Cues only, no background "ambience" (it would play for hours).
// Value ranges: gain/reverb 0–1, attack 0.002–2 s, release 0.01–4 s, step 0–2 s, 1–16 notes, filter 20–10000 Hz.
import type { ThemeSetArgs } from 'claude-code'

type Sound = NonNullable<ThemeSetArgs['sound']>

export const SOUND: Sound = {
  cues: {
    // you sent a message: two soft rising bells
    send: { layers: [{ wave: 'bell', notes: ['C6', 'E6'], step: 0.06, gain: 0.22, release: 0.5 }] },
    // a tool runs: happens often, so one very quiet tick
    tool: { layers: [{ wave: 'sine', notes: ['G6'], gain: 0.06, attack: 0.003, release: 0.08 }] },
    // reply finished: three rising notes, a little reverb
    done: { layers: [{ wave: 'bell', notes: ['E5', 'G5', 'C6'], step: 0.12, gain: 0.32, release: 1.2 }], reverb: 0.2 },
    // needs your answer / permission: high-low, a bit louder
    ask: { layers: [{ wave: 'bell', notes: ['D6', 'A5'], step: 0.18, gain: 0.38, release: 0.9 }], reverb: 0.15 },
    // conversation compacted: a soft breeze
    compact: { layers: [{ wave: 'pink', gain: 0.12, attack: 0.3, release: 0.7, filter: { type: 'lowpass', hz: 400, to: 1800 } }] },
    // error: two falling notes, not harsh
    error: { layers: [{ wave: 'triangle', notes: ['E4', 'C4'], step: 0.15, gain: 0.25, release: 0.4 }] },
  },
}
