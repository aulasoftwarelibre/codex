'use client'

import { useActionState, useEffect, useEffectEvent, useState } from 'react'
import { Button, IconLinkButton } from '@/components/ui/button'
import { ComboBoxField, SelectField } from '@/components/ui/fields'
import { Form, SubmitButton } from '@/components/ui/form'
import { notifyError, notifySuccess } from '@/components/ui/notices'
import { PanelActions, SidePanel } from '@/components/ui/side-panel'
import type {
  LendableBook,
  LendableMember,
} from '@/core/loan/dto/responses/lending.response'
import {
  findLendableBooks,
  type LendBookForm,
  lendBook,
} from '@/core/loan/infrastructure/actions/lend-book'
import { FormResponse, fieldError } from '@/lib/zod/form-response'

/** What the panel needs to register a loan. */
export interface LoanPanelData {
  /** Chosen before opening it, for example by scanning. */
  book?: LendableBook
  members: readonly LendableMember[]
}

const option = (book: LendableBook) => ({
  description: book.authors.join(', '),
  id: book.id,
  label: book.title,
})

interface LoanPanelProperties {
  data?: LoanPanelData
  onClose: () => void
}

export function LoanPanel({ data, onClose }: LoanPanelProperties) {
  return (
    <SidePanel
      hint="En nombre de un socio, cuando se lleva el libro en persona."
      isOpen={!!data}
      onClose={onClose}
      title="Registrar préstamo"
    >
      {data && <LoanForm data={data} onClose={onClose} />}
    </SidePanel>
  )
}

function LoanForm({
  data,
  onClose,
}: {
  data: LoanPanelData
  onClose: () => void
}) {
  const [state, action] = useActionState(
    lendBook,
    FormResponse.initialState<LendBookForm>({
      bookId: data.book?.id ?? '',
      userId: '',
    }),
  )
  const [books, setBooks] = useState<LendableBook[]>(
    data.book ? [data.book] : [],
  )

  const saved = useEffectEvent((response: typeof state) => {
    if (response.success) {
      notifySuccess(response.message)
      onClose()
      return
    }
    const general = fieldError(response, 'general')
    if (general) notifyError(general)
  })

  useEffect(() => saved(state), [state])

  async function search(query: string) {
    setBooks(await findLendableBooks(query))
  }

  return (
    <Form action={action} aria-label="Registrar préstamo">
      <ComboBoxField
        action={
          <IconLinkButton
            href="/scan?lend=1"
            icon="scan"
            label="Escanear código de barras"
          />
        }
        defaultInputValue={data.book?.title}
        defaultSelectedKey={data.book?.id}
        empty="Ningún libro disponible coincide"
        hint="Solo libros disponibles"
        label="Libro"
        menuTrigger="focus"
        name="bookId"
        onFocus={() => books.length === 0 && search('')}
        onSearch={search}
        options={books.map(option)}
        placeholder="Título, autor o ISBN"
        state={state}
      />
      <SelectField
        label="Socio"
        name="userId"
        options={data.members.map((member) => ({
          description: member.email,
          id: member.id,
          label: member.name,
        }))}
        state={state}
      />
      <PanelActions>
        <Button onPress={onClose} size="sm" variant="alt">
          Cancelar
        </Button>
        <SubmitButton size="sm">Registrar</SubmitButton>
      </PanelActions>
    </Form>
  )
}
