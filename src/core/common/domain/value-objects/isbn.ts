import { DomainError } from '@/core/common/domain/errors/domain-error'

function checkDigit13(digits: string): number {
  const sum = [...digits.slice(0, 12)].reduce(
    (total, digit, index) => total + Number(digit) * (index % 2 === 0 ? 1 : 3),
    0,
  )

  return (10 - (sum % 10)) % 10
}

function checkDigit10(digits: string): string {
  const sum = [...digits.slice(0, 9)].reduce(
    (total, digit, index) => total + Number(digit) * (10 - index),
    0,
  )
  const remainder = (11 - (sum % 11)) % 11

  return remainder === 10 ? 'X' : String(remainder)
}

export class Isbn {
  private constructor(public readonly value: string) {}

  static create(code: string): Isbn {
    const clean = code.replaceAll(/[\s-]/g, '').toUpperCase()

    if (/^\d{9}[\dX]$/.test(clean) && checkDigit10(clean) === clean[9]) {
      const body = `978${clean.slice(0, 9)}`

      return new Isbn(`${body}${checkDigit13(`${body}0`)}`)
    }

    if (
      /^97[89]\d{10}$/.test(clean) &&
      checkDigit13(clean) === Number(clean[12])
    ) {
      return new Isbn(clean)
    }

    throw DomainError.cause('El ISBN no es válido.')
  }

  toIsbn10(): string | undefined {
    if (!this.value.startsWith('978')) return undefined

    const body = this.value.slice(3, 12)

    return `${body}${checkDigit10(body)}`
  }
}
