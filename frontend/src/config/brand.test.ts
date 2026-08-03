import { describe, expect, it } from 'vitest'
import indexHtml from '../../index.html?raw'
import { BRAND } from './brand'

describe('brand identity', () => {
  it('defines the approved shared product identity', () => {
    expect(BRAND).toMatchObject({
      fullName: 'Next Swell NZ',
      shortName: 'Next Swell',
      wordmark: 'NEXT SWELL',
      countryMark: 'NZ',
      tagline: 'Find your next window.',
      descriptor: 'Aotearoa surf forecasts',
    })
  })

  it('keeps browser metadata aligned with the shared identity', () => {
    expect(indexHtml).toContain(`<title>${BRAND.pageTitle}</title>`)
    expect(indexHtml).toContain(`content="${BRAND.metaDescription}"`)
    expect(indexHtml).toContain(`content="${BRAND.fullName}"`)
    expect(indexHtml).not.toMatch(/Breakline/i)
  })
})
