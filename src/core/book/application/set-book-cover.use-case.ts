import { Cover } from '@/core/book/domain/model/cover'
import type { BookCovers } from '@/core/book/domain/services/book-covers.repository'
import type { SetBookCoverRequest } from '@/core/book/dto/requests/set-book-cover.request'
import { BookId } from '@/core/common/domain/value-objects/book-id'

export class SetBookCoverUseCase {
  constructor(private readonly covers: BookCovers) {}

  async with(command: SetBookCoverRequest): Promise<void> {
    await this.covers.save(
      BookId.create(command.id),
      Cover.create(command.data),
    )
  }
}
