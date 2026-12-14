import { describe, expect, it } from 'vitest'

import { DomainError } from '@/core/common/domain/errors/domain-error'
import { Isbn } from '@/core/common/domain/value-objects/isbn'

describe('Isbn', () => {
  it('should keep a valid ISBN-13', () => {
    expect(Isbn.create('9780306406157').value).toBe('9780306406157')
  })

  it('should ignore hyphens and spaces', () => {
    expect(Isbn.create('978-0-306-40615-7').value).toBe('9780306406157')
    expect(Isbn.create(' 978 0306406157 ').value).toBe('9780306406157')
  })

  it('should convert an ISBN-10 to ISBN-13', () => {
    expect(Isbn.create('0306406152').value).toBe('9780306406157')
  })

  it('should accept an ISBN-10 ending in X', () => {
    expect(Isbn.create('080442957X').value).toBe('9780804429573')
  })

  it.each(['9780306406158', '0306406153', '1234567890123', 'abc', '', '123'])(
    'should reject %j',
    (code) => {
      expect(() => Isbn.create(code)).toThrowError(DomainError)
    },
  )

  it('should give the ISBN-10 of a 978 ISBN', () => {
    expect(Isbn.create('9780306406157').toIsbn10()).toBe('0306406152')
    expect(Isbn.create('9780804429573').toIsbn10()).toBe('080442957X')
  })

  it('should have no ISBN-10 for a 979 ISBN', () => {
    expect(Isbn.create('9791032300039').toIsbn10()).toBeUndefined()
  })
})
