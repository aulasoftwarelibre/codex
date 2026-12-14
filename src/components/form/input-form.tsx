'use client'

import {
  Description,
  FieldError,
  Input,
  InputGroup,
  Label,
  TextField,
} from '@heroui/react'
import type { ReactNode } from 'react'

import type { FormResponse } from '@/lib/zod/form-response'

export type FormInputProperties = {
  'aria-label'?: string
  label?: string
  name: string
  placeholder?: string
  description?: ReactNode
  startContent?: ReactNode
  endContent?: ReactNode
  state: FormResponse<unknown>
  defaultValue?: string
  type?: string
  autoFocus?: boolean
  isRequired?: boolean
  isDisabled?: boolean
  isReadOnly?: boolean
  autoComplete?: string
  min?: string | number
  max?: string | number
  step?: string | number
  onChange?: (value: string) => void
}

export function InputForm(properties: FormInputProperties) {
  const {
    'aria-label': ariaLabel,
    label,
    name,
    state,
    placeholder = label,
    description,
    startContent,
    endContent,
    defaultValue,
    type,
    autoFocus,
    isRequired,
    isDisabled,
    isReadOnly,
    autoComplete,
    min,
    max,
    step,
    onChange,
  } = properties

  const errors = state?.success === false ? state.errors : []

  const errorMessage = errors
    .filter((error) => error.path[0] === name)
    .map((error) => error.message)
    .join(', ')

  return (
    <TextField
      aria-label={ariaLabel}
      defaultValue={defaultValue}
      isDisabled={isDisabled}
      isInvalid={!!errorMessage}
      isReadOnly={isReadOnly}
      isRequired={isRequired}
      name={name}
      onChange={onChange}
      type={type}
      variant="secondary"
      className="rounded-none"
    >
      {label && <Label>{label}</Label>}
      {description && <Description>{description}</Description>}

      {startContent || endContent ? (
        <InputGroup>
          {startContent && (
            <InputGroup.Prefix>{startContent}</InputGroup.Prefix>
          )}
          <InputGroup.Input
            autoComplete={autoComplete}
            autoFocus={autoFocus}
            max={max}
            min={min}
            placeholder={placeholder}
            step={step}
            className="rounded-none w-full"
          />
          {endContent && <InputGroup.Suffix>{endContent}</InputGroup.Suffix>}
        </InputGroup>
      ) : (
        <Input
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          max={max}
          min={min}
          placeholder={placeholder}
          step={step}
        />
      )}

      {errorMessage && <FieldError>{errorMessage}</FieldError>}
    </TextField>
  )
}
