import type { BreakType } from './types'

const BREAK_TYPE_LABELS: Record<BreakType, string> = {
  BEACH: 'Beach',
  POINT: 'Point',
  REEF: 'Reef',
  RIVER_MOUTH: 'River mouth',
  OTHER: 'Other',
}

export function formatBreakType(breakType: BreakType): string {
  return BREAK_TYPE_LABELS[breakType]
}
