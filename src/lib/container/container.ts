import { CreateBookUseCase } from '@/core/book/application/create-book.use-case'
import { EditBookUseCase } from '@/core/book/application/edit-book.use-case'
import { LoanBookUseCase } from '@/core/book/application/loan-book-use.case'
import { RestoreBookUseCase } from '@/core/book/application/restore-book.use-case'
import { ReturnAndWithdrawBookUseCase } from '@/core/book/application/return-and-withdraw-book.use-case'
import { ReturnBookUseCase } from '@/core/book/application/return-book.use-case'
import { SetBookCoverUseCase } from '@/core/book/application/set-book-cover.use-case'
import { WithdrawBookUseCase } from '@/core/book/application/withdraw-book.use-case'
import { BookLookup } from '@/core/book/infrastructure/lookup/book-lookup'
import { FindBookQuery } from '@/core/book/infrastructure/queries/find-book.query'
import { FindBookCoverQuery } from '@/core/book/infrastructure/queries/find-book-cover.query'
import { FindBookIdByIsbnQuery } from '@/core/book/infrastructure/queries/find-book-id-by-isbn.query'
import { FindCatalogQuery } from '@/core/book/infrastructure/queries/find-catalog.query'
import { FindManagementBooksQuery } from '@/core/book/infrastructure/queries/find-management-books.query'
import { BookCoversPrisma } from '@/core/book/infrastructure/services/book-covers-prisma.repository'
import { BooksPrisma } from '@/core/book/infrastructure/services/books-prisma.repository'
import { UnitOfWorkPrisma } from '@/core/common/infrastructure/services/unit-of-work-prisma'
import { FindLendingQuery } from '@/core/loan/infrastructure/queries/find-lending.query'
import { FindManagementLoansQuery } from '@/core/loan/infrastructure/queries/find-management-loans.query'
import { FindMyLoansQuery } from '@/core/loan/infrastructure/queries/find-my-loans.query'
import { GetHistoricalLoansQuery } from '@/core/loan/infrastructure/queries/get-historical-loans.query'
import { DeleteReviewUseCase } from '@/core/review/application/delete-review.use-case'
import { SaveReviewUseCase } from '@/core/review/application/save-review.use-case'
import { FindMyReviewsQuery } from '@/core/review/infrastructure/queries/find-my-reviews.query'
import { GetReviewStatsQuery } from '@/core/review/infrastructure/queries/get-review-stats.query'
import { GetReviewsQuery } from '@/core/review/infrastructure/queries/get-reviews.query'
import { ReviewsPrisma } from '@/core/review/infrastructure/services/reviews-prisma.repository'
import { EnableUserUseCase } from '@/core/user/application/enable-user.use-case'
import { FindUserUseCase } from '@/core/user/application/find-user.use-case'
import { UpdateSettingUseCase } from '@/core/user/application/update-setting.use-case'
import { UpdateUserUseCase } from '@/core/user/application/update-user.use-case'
import { DeleteUserCommand } from '@/core/user/infrastructure/commands/delete-user.command'
import { EditUserCommand } from '@/core/user/infrastructure/commands/edit-user.command'
import { RegisterUserCommand } from '@/core/user/infrastructure/commands/register-user.command'
import { FindManagementUsersQuery } from '@/core/user/infrastructure/queries/find-management-users.query'
import { UsersPrisma } from '@/core/user/infrastructure/services/users-prisma.repository'
import { prisma } from '@/lib/prisma/prisma'

const Container = {
  init: () => {
    const users = new UsersPrisma(prisma)
    const books = new BooksPrisma(prisma)
    const bookCovers = new BookCoversPrisma(prisma)
    const reviews = new ReviewsPrisma(prisma)
    const unitOfWork = new UnitOfWorkPrisma(prisma)
    const findCatalog = new FindCatalogQuery(prisma)

    return {
      bookLookup: new BookLookup({
        googleBooksKey: process.env.GOOGLE_BOOKS_API_KEY || undefined,
      }),
      createBook: new CreateBookUseCase(books),
      deleteReview: new DeleteReviewUseCase(reviews),
      deleteUser: new DeleteUserCommand(prisma),
      saveReview: new SaveReviewUseCase(reviews),
      editBook: new EditBookUseCase(books),
      editUser: new EditUserCommand(prisma),
      enableUser: new EnableUserUseCase(users),
      findBook: new FindBookQuery(prisma),
      findBookIdByIsbn: new FindBookIdByIsbnQuery(prisma),
      findBookCover: new FindBookCoverQuery(prisma),
      findCatalog,
      findLending: new FindLendingQuery(prisma),
      findManagementBooks: new FindManagementBooksQuery(findCatalog),
      findManagementLoans: new FindManagementLoansQuery(prisma),
      findManagementUsers: new FindManagementUsersQuery(prisma),
      findMyLoans: new FindMyLoansQuery(prisma),
      findMyReviews: new FindMyReviewsQuery(prisma),
      findUser: new FindUserUseCase(users),
      getHistoricalLoans: new GetHistoricalLoansQuery(prisma),
      getReviews: new GetReviewsQuery(prisma),
      getReviewsStats: new GetReviewStatsQuery(prisma),
      loanBook: new LoanBookUseCase(unitOfWork),
      registerUser: new RegisterUserCommand(prisma),
      restoreBook: new RestoreBookUseCase(books),
      returnAndWithdrawBook: new ReturnAndWithdrawBookUseCase(unitOfWork),
      returnBook: new ReturnBookUseCase(unitOfWork),
      setBookCover: new SetBookCoverUseCase(bookCovers),
      updateSetting: new UpdateSettingUseCase(users),
      updateUser: new UpdateUserUseCase(users),
      withdrawBook: new WithdrawBookUseCase(books),
    }
  },
}

export const container = Container.init()
