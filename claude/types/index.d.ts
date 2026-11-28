// chat-skin-kit $.state contract
/** Golden pocket watch: the rateLimits Claude pushes in session.measure (read only) */
export type GaugeView = {
  limits: { kind: string; percentUsed: number; resetsAt?: string }[]
  /** when this reading arrived (ms); null = no reading yet */
  observedAt: number | null
}

declare module 'claude-code' {
  interface PluginState {
    'chat-skin-kit': { gauge: GaugeView }
  }
}
