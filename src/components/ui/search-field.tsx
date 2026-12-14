'use client'

import type { Ref } from 'react'
import {
  Input,
  SearchField as RACSearchField,
  type SearchFieldProps,
} from 'react-aria-components'

import { Icon } from '@/components/ui/icon'
import { cx } from '@/lib/utils/cx'

interface SearchFieldProperties
  extends Omit<
    SearchFieldProps,
    'aria-label' | 'children' | 'className' | 'render' | 'style'
  > {
  className?: string
  inputRef?: Ref<HTMLInputElement>
  label: string
  placeholder?: string
  /** `header`: the one of the whole app, with its icon. `list`: over a list. */
  variant?: 'header' | 'list'
}

/** Escape empties it. */
export function SearchField({
  className,
  inputRef,
  label,
  placeholder,
  variant = 'list',
  ...rest
}: SearchFieldProperties) {
  return (
    <RACSearchField
      {...rest}
      aria-label={label}
      className={cx(variant === 'header' ? 'srch' : 'find', className)}
    >
      {variant === 'header' && <Icon name="search" />}
      <Input
        className={variant === 'header' ? undefined : 'fi'}
        placeholder={placeholder}
        ref={inputRef}
      />
    </RACSearchField>
  )
}
