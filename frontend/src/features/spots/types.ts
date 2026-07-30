export type SpotType = 'KNOWN' | 'USER_CREATED'
export type SpotVisibility = 'PUBLIC' | 'PRIVATE'
export type BreakType = 'BEACH' | 'POINT' | 'REEF' | 'RIVER_MOUTH' | 'OTHER'

export interface SurfSpot {
  id: number
  slug: string
  name: string
  region: string
  subregion?: string | null
  breakType?: BreakType | null
  latitude: number
  longitude: number
  spotType: SpotType
  visibility: SpotVisibility
}

export interface UserSpot extends SurfSpot {
  spotType: 'USER_CREATED'
  visibility: 'PRIVATE'
  createdAt: string
  updatedAt: string
}

export type DisplaySpot = SurfSpot | UserSpot
