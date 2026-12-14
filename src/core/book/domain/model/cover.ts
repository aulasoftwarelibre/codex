import { DomainError } from '@/core/common/domain/errors/domain-error'

const SIGNATURES: {
  contentType: string
  matches: (b: Uint8Array) => boolean
}[] = [
  {
    contentType: 'image/jpeg',
    matches: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    contentType: 'image/png',
    matches: (b) =>
      [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every(
        (byte, index) => b[index] === byte,
      ),
  },
  {
    contentType: 'image/webp',
    matches: (b) => ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 12) === 'WEBP',
  },
]

function ascii(bytes: Uint8Array, start: number, end: number): string {
  return String.fromCharCode(...bytes.slice(start, end))
}

export class Cover {
  static readonly MAX_BYTES = 800 * 1024

  private constructor(
    public readonly contentType: string,
    public readonly data: Uint8Array,
  ) {}

  static create(data: Uint8Array): Cover {
    const signature = SIGNATURES.find(({ matches }) => matches(data))

    if (!signature) {
      throw DomainError.cause(
        'La portada debe ser una imagen JPEG, PNG o WebP.',
      )
    }

    if (data.byteLength > Cover.MAX_BYTES) {
      throw DomainError.cause('La portada es demasiado grande.')
    }

    return new Cover(signature.contentType, data)
  }
}
