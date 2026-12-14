'use client'

import { useActionState, useEffect } from 'react'
import toast from 'react-hot-toast'

import {
  BookCardActionAdminReturnButton,
  BookCardActionLoanButton,
  BookCardActionReturnButton,
} from '@/app/books/components/book-card-action-button'
import { showToast } from '@/components/form/toast'
import type { BookResponse } from '@/core/book/dto/responses/book.response'
import { loanAction } from '@/core/loan/infrastructure/actions/loan-actions'
import type { UserResponse } from '@/core/user/dto/responses/user.response'
import { FormResponse } from '@/lib/zod/form-response'

interface BookCardFormProperties {
  book: BookResponse
  me?: UserResponse
}

function useController(properties: BookCardFormProperties) {
  const { book, me } = properties

  const isLoaned = !!book.loan
  const isMember = !!me && me.roles.includes('ROLE_MEMBER')
  const isOwned = isLoaned && isMember && book.loan.user.id === me.id
  const isAdmin = !!me && me.roles.includes('ROLE_ADMIN')
  const canBorrow = isMember && !isLoaned
  const canAdminReturn = isAdmin && isLoaned && !isOwned
  const isActive = canBorrow || isOwned || canAdminReturn

  const currentAction = useActionState(
    loanAction,
    FormResponse.initialState({ action: 'loan', bookId: book.id }),
  )

  return { canAdminReturn, currentAction, isActive, isOwned, ...properties }
}

export function BookCardForm(properties: BookCardFormProperties) {
  const {
    canAdminReturn,
    currentAction: [state, action],
    isActive,
    isOwned,
  } = useController(properties)

  useEffect(() => {
    if (state?.success) {
      showToast(state.message)
    } else if (state?.errors?.length) {
      toast.error(state.errors[0]?.message ?? 'Error')
    }
  }, [state])

  if (!isActive) {
    return null
  }

  const isReturn = isOwned || canAdminReturn

  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (
          canAdminReturn &&
          !globalThis.confirm('¿Devolver el libro en nombre de su prestatario?')
        ) {
          event.preventDefault()
        }
      }}
    >
      <input name="bookId" type="hidden" value={state.data.bookId} />
      <input name="action" type="hidden" value={isReturn ? 'return' : 'loan'} />
      {canAdminReturn ? (
        <BookCardActionAdminReturnButton />
      ) : isOwned ? (
        <BookCardActionReturnButton />
      ) : (
        <BookCardActionLoanButton />
      )}
    </form>
  )
}
