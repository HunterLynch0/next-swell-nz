export interface ForecastLocation {
  latitude: number
  longitude: number
}

export interface ForecastHour {
  time: string
  waveHeightMetres: number | null
  waveDirectionDegrees: number | null
  wavePeriodSeconds: number | null
  swellHeightMetres: number | null
  swellDirectionDegrees: number | null
  swellPeriodSeconds: number | null
  swellPeakPeriodSeconds: number | null
  secondarySwellHeightMetres: number | null
  secondarySwellDirectionDegrees: number | null
  secondarySwellPeriodSeconds: number | null
  windSpeedKnots: number | null
  windDirectionDegrees: number | null
  windGustKnots: number | null
  weatherCode: number | null
  seaSurfaceTemperatureCelsius: number | null
}

export interface SurfForecast {
  spotId: number
  spotName: string
  requestedLocation: ForecastLocation
  marineGridLocation: ForecastLocation
  weatherGridLocation: ForecastLocation
  timezone: string
  retrievedAt: string
  hourly: ForecastHour[]
}

export type ForecastCategory = 'public' | 'private'
