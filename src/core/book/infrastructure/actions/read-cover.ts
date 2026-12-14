import { Cover } from '@/core/book/domain/model/cover'
import { DomainError } from '@/core/common/domain/errors/domain-error'

type CoverResult =
  { data?: Uint8Array; success: true } | { message: string; success: false }

export async function readCover(formData: FormData): Promise<CoverResult> {
  const file = formData.get('cover')

  if (!(file instanceof Blob) || file.size === 0) {
    return { success: true }
  }

  const data = new Uint8Array(await file.arrayBuffer())

  try {
    Cover.create(data)
  } catch (error) {
    if (error instanceof DomainError) {
      return { message: error.message, success: false }
    }
    throw error
  }

  return { data, success: true }
}
