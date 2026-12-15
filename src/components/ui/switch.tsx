'use client'

import {
  FieldError,
  SwitchButton,
  SwitchField,
  type SwitchFieldProps,
  Text,
} from 'react-aria-components'

import { cx } from '@/lib/utils/cx'
import { type FormResponse, fieldError } from '@/lib/zod/form-response'

interface SwitchProperties
  extends Omit<
    SwitchFieldProps,
    'aria-label' | 'children' | 'className' | 'isInvalid' | 'render' | 'style'
  > {
  className?: string
  hint?: string
  label: string
  /** Who or what it is about, where there is one switch for each. Not shown. */
  of?: string
  state?: FormResponse<unknown>
  /** `row`: text on the left. `compact`: small text. `bare`: no text. */
  variant?: 'row' | 'compact' | 'bare'
}

export function Switch({
  className,
  hint,
  label,
  name,
  of,
  state,
  variant = 'row',
  ...rest
}: SwitchProperties) {
  const error = fieldError(state, name)

  return (
    <SwitchField
      {...rest}
      aria-label={of ? `${label}: ${of}` : label}
      className={cx('sw-f', variant, className)}
      isInvalid={!!error}
      name={name}
      validationBehavior="aria"
    >
      <SwitchButton className="sw-l">
        {variant !== 'bare' && <b>{label}</b>}
        <SwitchMark />
      </SwitchButton>
      {hint && (
        <Text className="hint" slot="description">
          {hint}
        </Text>
      )}
      <FieldError className="err">
        <span role="alert">{error}</span>
      </FieldError>
    </SwitchField>
  )
}

/** Only the drawing: something around it says if it is on, with `data-selected`. */
export function SwitchMark({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cx('sw', className)} />
}
