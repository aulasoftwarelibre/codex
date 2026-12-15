'use client'

import { useState } from 'react'

import { Avatar } from '@/components/ui/avatar'
import { Button, type ButtonProperties } from '@/components/ui/button'
import { ConfirmDialog, Dialog, DialogActions } from '@/components/ui/dialog'
import { SelectField, TextAreaField } from '@/components/ui/fields'
import { notifyError, notifySuccess } from '@/components/ui/notices'
import { Who } from '@/components/ui/who'
import type { BookResponse } from '@/core/book/dto/responses/book.response'
import {
  restoreBook,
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

function OnLoan({
  book,
  isOpen,
  now,
  onClose,
}: {
  book: WithdrawnBook
  isOpen: boolean
  now: Date
  onClose: () => void
}) {
  const borrower = book.loan?.user

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      role="alertdialog"
      title="Este libro está prestado"
    >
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
      <DialogActions>
        <Button onPress={onClose} variant="alt">
          Cancelar
        </Button>
      </DialogActions>
    </Dialog>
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
    const result = await withdrawBook(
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
      {book.loan ? (
        <OnLoan
          book={book}
          isOpen={isOpen}
          now={now ?? new Date()}
          onClose={close}
        />
      ) : (
        <ConfirmDialog
          action={confirm}
          confirmLabel="Dar de baja"
          isOpen={isOpen}
          onClose={close}
          pendingLabel="Dando de baja"
          title={`¿Dar de baja «${book.title}»?`}
        >
          <p>
            Dejará de verse en el catálogo. Se conservan su histórico de
            préstamos y sus reseñas, y podrás restaurarlo desde Gestión, en «De
            baja».
          </p>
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
      )}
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
