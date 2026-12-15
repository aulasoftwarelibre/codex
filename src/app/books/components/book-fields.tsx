'use client'

import { TextField } from '@/components/ui/fields'
import type { FormResponse } from '@/lib/zod/form-response'

export interface BookTexts {
  authors: string
  title: string
}

interface BookFieldsProperties {
  /** With it, the fields show `values` and tell each change. */
  onChange?: (patch: Partial<BookTexts>) => void
  state: FormResponse<unknown>
  values: BookTexts
}

/** The title and authors of a book, in every form that registers or edits one. */
export function BookFields({ onChange, state, values }: BookFieldsProperties) {
  const bind = (name: keyof BookTexts) =>
    onChange
      ? {
          onChange: (value: string) => onChange({ [name]: value }),
          value: values[name],
        }
      : { defaultValue: values[name] }

  return (
    <>
      <TextField {...bind('title')} label="Título" name="title" state={state} />
      <TextField
        {...bind('authors')}
        hint="Separados por comas"
        label="Autores"
        name="authors"
        state={state}
      />
    </>
  )
}
