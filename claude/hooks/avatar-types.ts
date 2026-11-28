// Shapes of the generated avatar data (avatar-ai.ts / avatar-user.ts). Pictures are base64 JPEG.
export type Mood = 'happy' | 'think' | 'tease' | 'care'
export type Face = { open: string; shut?: string; talk?: string }
export type Outfit = Face & {
  id: string
  label: string
  /** daily = rotates one per day; seasonal = worn only inside `windows` */
  kind: string
  /** MM-DD (every year) or YYYY-MM-DD (that year only); from > to wraps the new year */
  windows: { from: string; to: string }[]
  /** optional per-outfit mood faces (from a sheet4x2 sprite) */
  moods?: Partial<Record<Mood, Face>>
}
