import { describe, expect, it } from 'vitest'

import { Cover } from '@/core/book/domain/model/cover'

const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1])
const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 1, 2])
const webp = Uint8Array.from([
  ...'RIFF'.split('').map((c) => c.charCodeAt(0)),
  0,
  0,
  0,
  0,
  ...'WEBP'.split('').map((c) => c.charCodeAt(0)),
])

describe('Cover', () => {
  it.each([
    ['image/png', png],
    ['image/jpeg', jpeg],
    ['image/webp', webp],
  ])('should accept a %s image', (contentType, data) => {
    expect(Cover.create(data).contentType).toBe(contentType)
  })

  it('should detect the type from the content, not from the name', () => {
    expect(Cover.create(png).contentType).toBe('image/png')
  })

  it('should reject files that are not images', () => {
    const text = new TextEncoder().encode('<html>not an image</html>')

    expect(() => Cover.create(text)).toThrowError(
      'La portada debe ser una imagen JPEG, PNG o WebP.',
    )
  })

  it('should reject empty files', () => {
    expect(() => Cover.create(new Uint8Array())).toThrowError(
      'La portada debe ser una imagen JPEG, PNG o WebP.',
    )
  })

  it('should reject images that are too large', () => {
    const big = new Uint8Array(Cover.MAX_BYTES + 1)
    big.set(jpeg)

    expect(() => Cover.create(big)).toThrowError(
      'La portada es demasiado grande.',
    )
  })

  it('should accept images at the size limit', () => {
    const limit = new Uint8Array(Cover.MAX_BYTES)
    limit.set(jpeg)

    expect(Cover.create(limit).data.byteLength).toBe(Cover.MAX_BYTES)
  })
})
