'use client'

import { useState } from 'react'

import { Avatar } from '@/components/ui/avatar'
import { Button, type ButtonProperties } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/dialog'
import { SelectField, TextAreaField } from '@/components/ui/fields'
import { NoticeBox } from '@/components/ui/notice-box'
import { notifyError, notifySuccess } from '@/components/ui/notices'
import { Who } from '@/components/ui/who'
import type { BookResponse } from '@/core/book/dto/responses/book.response'
import {
  restoreBook,
  returnAndWithdrawBook,
  withdrawBook,
} from '@/core/book/infrastructure/actions/withdraw-book'
import { daysSince, longDate } from '@/lib/utils/dates'
import { pluralize } from '@/lib/utils/pluralize'
import { FormResponse } from '@/lib/zod/form-response'

export const withdrawalReasons = {
  DAMAGED: 'Deteriorado',
  DONATED: 'Donado o retirado',
  LOST: 'Perdido',
  OTHER: 'Otro',
} as const

const reasonOptions = (['LOST', 'DAMAGED', 'DONATED', 'OTHER'] as const).map(
  (id) => ({ id, label: withdrawalReasons[id] }),
)

type WithdrawnBook = Pick<BookResponse, 'id' | 'loan' | 'title'>

interface WithdrawBookProperties {
  book: WithdrawnBook
  className?: string
  fullWidth?: boolean
  /** Instead of "Dar de baja". */
  label?: string
  now?: Date
  onWithdrawn?: () => void
  size?: ButtonProperties['size']
}

function sinceWhen(startsAt: Date, now: Date) {
  const days = daysSince(startsAt, now)

  return days === 0
    ? `Desde hoy, ${longDate(startsAt)}`
    : `Desde el ${longDate(startsAt)}, hace ${pluralize(days, 'día', 'días')}`
}

function LoanDetails({ book, now }: { book: WithdrawnBook; now: Date }) {
  const borrower = book.loan?.user

  return (
    <>
      <p>
        Para dar de baja «{book.title}» antes hay que registrar su devolución.
      </p>
      {book.loan && (
        <div className="rounded-12 border border-line px-3.5 py-3">
          <Who
            details={[sinceWhen(book.loan.startsAt, now)]}
            media={
              <Avatar image={borrower?.image} name={borrower?.name} size="s" />
            }
            title={borrower?.name ?? 'Prestado'}
          />
        </div>
      )}
      <NoticeBox>
        Si se ha perdido, devuélvelo y dalo de baja con el motivo «Perdido». El
        préstamo queda en el histórico.
      </NoticeBox>
    </>
  )
}

/** Asks for the reason and a note; a book on loan has to be returned first. */
export function WithdrawBook({
  book,
  className,
  fullWidth,
  label = 'Dar de baja',
  now,
  onWithdrawn,
  size = 'sm',
}: WithdrawBookProperties) {
  const [isOpen, setOpen] = useState(false)
  const close = () => setOpen(false)

  async function confirm(data: FormData) {
    data.set('bookId', book.id)
    const result = await (book.loan ? returnAndWithdrawBook : withdrawBook)(
      FormResponse.initialState({ bookId: book.id, reason: '' }),
      data,
    )

    if (!result.success) {
      notifyError(result.errors[0]?.message ?? 'Error')
      return
    }
    notifySuccess(result.message)
    close()
    onWithdrawn?.()
  }

  return (
    <>
      <Button
        className={className}
        fullWidth={fullWidth}
        onPress={() => setOpen(true)}
        size={size}
        variant="bad"
      >
        {label}
      </Button>
      <ConfirmDialog
        action={confirm}
        confirmLabel={book.loan ? 'Devolver y dar de baja' : 'Dar de baja'}
        isOpen={isOpen}
        onClose={close}
        pendingLabel={
          book.loan ? 'Devolviendo y dando de baja' : 'Dando de baja'
        }
        title={
          book.loan
            ? 'Este libro está prestado'
            : `¿Dar de baja «${book.title}»?`
        }
      >
        {book.loan ? (
          <LoanDetails book={book} now={now ?? new Date()} />
        ) : (
          <p>
            Dejará de verse en el catálogo. Se conservan su histórico de
            préstamos y sus reseñas, y podrás restaurarlo desde Gestión, en «De
            baja».
          </p>
        )}
        <SelectField
          defaultValue="LOST"
          label="Motivo"
          name="reason"
          options={reasonOptions}
        />
        <TextAreaField
          label="Nota"
          name="note"
          placeholder="Opcional"
          rows={2}
        />
      </ConfirmDialog>
    </>
  )
}

interface RestoreBookProperties {
  bookId: string
  className?: string
  onRestored?: () => void
  size?: ButtonProperties['size']
}

/** Puts a withdrawn book back in the catalog, without asking. */
export function RestoreBook({
  bookId,
  className,
  onRestored,
  size = 'sm',
}: RestoreBookProperties) {
  const [isPending, setPending] = useState(false)

  async function restore() {
    setPending(true)
    const data = new FormData()
    data.set('bookId', bookId)
    const result = await restoreBook(
      FormResponse.initialState({ bookId }),
      data,
    )
    setPending(false)

    if (result.success) {
      notifySuccess(result.message)
      onRestored?.()
    } else {
      notifyError(result.errors[0]?.message ?? 'Error')
    }
  }

  return (
    <Button
      className={className}
      isPending={isPending}
      onPress={restore}
      size={size}
      variant="alt"
    >
      Restaurar
    </Button>
  )
}
