export type SpotType = 'KNOWN' | 'USER_CREATED'
export type SpotVisibility = 'PUBLIC' | 'PRIVATE'

export interface SurfSpot {
  id: number
  slug: string
  name: string
  region: string
  latitude: number
  longitude: number
  spotType: SpotType
  visibility: SpotVisibility
}

export interface PrototypeSpotConditions {
  rating: number
  swellHeight: string
  swellDirection: string
  swellPeriod: string
  wind: string
  tide: string
  forecastSummary: string
}

export interface SurfSpotWithConditions extends SurfSpot, PrototypeSpotConditions {
  hasPrototypeConditions: boolean
}
