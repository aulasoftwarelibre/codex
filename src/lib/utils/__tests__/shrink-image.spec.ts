import { describe, expect, it } from 'vitest'

import { fitWithin } from '@/lib/utils/shrink-image'

describe('fitWithin', () => {
  it('should shrink a phone photo keeping its proportions', () => {
    expect(fitWithin(4032, 3024)).toEqual({ height: 900, width: 1200 })
  })

  it('should shrink portrait photos by their height', () => {
    expect(fitWithin(3024, 4032)).toEqual({ height: 1200, width: 900 })
  })

  it('should not enlarge small images', () => {
    expect(fitWithin(300, 400)).toEqual({ height: 400, width: 300 })
  })
})
