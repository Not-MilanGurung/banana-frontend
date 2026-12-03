export const MODES = [
  { value: 'NO_LIMIT', label: 'No limit', timed: false },
  { value: 'TWENTY', label: '20s', timed: false },
  { value: 'TEN', label: '10s', timed: false },
  { value: 'FIVE', label: '5s', timed: false },
] as const

export type Difficulty = (typeof MODES)[number]['value']
export type Scores = Record<Difficulty, number>

export const DEFAULT_MODE: Difficulty = 'NO_LIMIT'
export const EMPTY_SCORES: Scores = { NO_LIMIT: 0, TEN: 0, FIVE: 0, TWENTY: 0 }

export function parseMode(v?: string): Difficulty {
  return MODES.some((m) => m.value === v) ? (v as Difficulty) : DEFAULT_MODE
}

export function modeLabel(d: Difficulty) {
  return MODES.find((m) => m.value === d)!.label
}