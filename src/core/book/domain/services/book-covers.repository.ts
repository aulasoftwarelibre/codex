import type { Cover } from '@/core/book/domain/model/cover'
import type { BookId } from '@/core/common/domain/value-objects/book-id'

export interface BookCovers {
  save(bookId: BookId, cover: Cover): Promise<void>
}
