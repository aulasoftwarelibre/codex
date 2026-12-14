'use client'

import { FieldError, Label, TextArea, TextField } from '@heroui/react'

import type { FormResponse } from '@/lib/zod/form-response'

export type TextareaFormProperties = {
  label?: string
  name: string
  placeholder?: string
  state: FormResponse<unknown>
  defaultValue?: string
  isRequired?: boolean
  isDisabled?: boolean
  isReadOnly?: boolean
  rows?: number
}

export function TextareaForm(properties: TextareaFormProperties) {
  const {
    label,
    name,
    state,
    placeholder,
    defaultValue,
    isRequired,
    isDisabled,
    isReadOnly,
    rows,
  } = properties

  const errors = state?.success === false ? state.errors : []

  const errorMessage = errors
    .filter((error) => error.path[0] === name)
    .map((error) => error.message)
    .join(', ')

  return (
    <TextField
      variant="secondary"
      defaultValue={defaultValue}
      isDisabled={isDisabled}
      isInvalid={!!errorMessage}
      isReadOnly={isReadOnly}
      isRequired={isRequired}
      name={name}
    >
      {label && <Label>{label}</Label>}
      <TextArea placeholder={placeholder || label} rows={rows} />
      {errorMessage && <FieldError>{errorMessage}</FieldError>}
    </TextField>
  )
}
