import type {
  PrototypeSpotConditions,
  SurfSpot,
  SurfSpotWithConditions,
} from './types'

const FALLBACK_PROTOTYPE_CONDITIONS: PrototypeSpotConditions = {
  rating: 0,
  swellHeight: 'Not available',
  swellDirection: 'Not available',
  swellPeriod: 'Not available',
  wind: 'Not available',
  tide: 'Not available',
  forecastSummary:
    'Prototype forecast conditions are not available for this spot yet.',
}

/**
 * Temporary demonstration conditions keyed by the stable backend spot slug.
 * These values are not persisted and are not suitable for surf or safety decisions.
 */
export const PROTOTYPE_CONDITIONS_BY_SLUG: Readonly<
  Record<string, PrototypeSpotConditions>
> = {
  'manu-bay': {
    rating: 8.4,
    swellHeight: '1.8 m',
    swellDirection: 'SW',
    swellPeriod: '13 s',
    wind: 'Light offshore E',
    tide: 'Mid tide, rising',
    forecastSummary: 'Clean, lined-up lefts with a steady long-period pulse.',
  },
  'ngarunui-beach': {
    rating: 6.8,
    swellHeight: '1.4 m',
    swellDirection: 'SW',
    swellPeriod: '11 s',
    wind: 'Light E',
    tide: 'Low tide, rising',
    forecastSummary: 'Peaky beach breaks with the best shape around the banks.',
  },
  piha: {
    rating: 7.2,
    swellHeight: '1.7 m',
    swellDirection: 'WSW',
    swellPeriod: '12 s',
    wind: 'Gentle SE',
    tide: 'Mid tide',
    forecastSummary:
      'Consistent west-coast energy with improving morning shape.',
  },
  muriwai: {
    rating: 6.5,
    swellHeight: '1.6 m',
    swellDirection: 'W',
    swellPeriod: '11 s',
    wind: 'Light variable',
    tide: 'High tide, falling',
    forecastSummary: 'Plenty of swell with workable peaks away from the crowd.',
  },
  whangamata: {
    rating: 5.9,
    swellHeight: '0.9 m',
    swellDirection: 'NE',
    swellPeriod: '9 s',
    wind: 'Light W',
    tide: 'Mid tide, rising',
    forecastSummary:
      'Small but tidy northeast lines, best on the incoming tide.',
  },
  'mount-maunganui': {
    rating: 6.1,
    swellHeight: '1.0 m',
    swellDirection: 'ENE',
    swellPeriod: '10 s',
    wind: 'Gentle SW',
    tide: 'Low tide',
    forecastSummary:
      'Fun, clean beach-break walls before the afternoon breeze.',
  },
  'wainui-beach': {
    rating: 7.8,
    swellHeight: '1.5 m',
    swellDirection: 'SE',
    swellPeriod: '12 s',
    wind: 'Light NW',
    tide: 'Mid tide, falling',
    forecastSummary: 'Open, punchy peaks with clean faces through the morning.',
  },
  'lyall-bay': {
    rating: 6.3,
    swellHeight: '1.2 m',
    swellDirection: 'S',
    swellPeriod: '10 s',
    wind: 'Moderate N',
    tide: 'High tide',
    forecastSummary: 'A groomed southerly pulse with sheltered conditions.',
  },
  'st-clair': {
    rating: 7.5,
    swellHeight: '1.6 m',
    swellDirection: 'SSE',
    swellPeriod: '12 s',
    wind: 'Light NW',
    tide: 'Mid tide, rising',
    forecastSummary: 'Quality southern lines with clean walls near the point.',
  },
  'new-brighton': {
    rating: 5.7,
    swellHeight: '1.0 m',
    swellDirection: 'E',
    swellPeriod: '9 s',
    wind: 'Light W',
    tide: 'Low tide, rising',
    forecastSummary: 'Small east-coast peaks offering relaxed morning waves.',
  },
}

export function withPrototypeConditions(spot: SurfSpot): SurfSpotWithConditions {
  const conditions = PROTOTYPE_CONDITIONS_BY_SLUG[spot.slug]

  return {
    ...spot,
    ...(conditions ?? FALLBACK_PROTOTYPE_CONDITIONS),
    hasPrototypeConditions: conditions !== undefined,
  }
}
