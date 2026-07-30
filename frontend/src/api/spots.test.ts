import { describe, expect, it } from 'vitest'
import { isSurfSpot } from './spots'

const KNOWN_SPOT = {
  id: 101,
  slug: 'anaura-bay',
  name: 'Anaura Bay',
  region: 'Gisborne',
  subregion: 'East Coast',
  breakType: 'BEACH',
  latitude: -38.243,
  longitude: 178.317,
  spotType: 'KNOWN',
  visibility: 'PUBLIC',
}

describe('public spot response validation', () => {
  it('accepts supported known-spot metadata', () => {
    expect(isSurfSpot(KNOWN_SPOT)).toBe(true)
  })

  it('accepts null or absent optional metadata for existing spots', () => {
    expect(
      isSurfSpot({
        ...KNOWN_SPOT,
        subregion: null,
        breakType: null,
      }),
    ).toBe(true)

    const { subregion: _subregion, breakType: _breakType, ...withoutMetadata } =
      KNOWN_SPOT
    expect(isSurfSpot(withoutMetadata)).toBe(true)
  })

  it('rejects an unsupported break type', () => {
    expect(isSurfSpot({ ...KNOWN_SPOT, breakType: 'SANDBAR' })).toBe(false)
  })
})
