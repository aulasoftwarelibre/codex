'use client'

import { type ReactNode, useId, useRef } from 'react'

import { Button } from '@/components/ui/button'

interface FileFieldProperties {
  accept?: string
  buttonLabel: string
  error?: string
  hint?: ReactNode
  label: string
  /** At its left, such as a preview of what was chosen. */
  media?: ReactNode
  name: string
  onChange?: (file: File | undefined) => void
}

/** A button that chooses a file, which the form around it sends under `name`. */
export function FileField({
  accept,
  buttonLabel,
  error,
  hint,
  label,
  media,
  name,
  onChange,
}: FileFieldProperties) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)

  return (
    <div className="file-fld">
      {media}
      <div className="fld">
        <label className="lbl" htmlFor={id}>
          {label}
        </label>
        <input
          accept={accept}
          aria-describedby={`${id}-hint ${id}-err`}
          aria-invalid={!!error || undefined}
          hidden
          id={id}
          name={name}
          onChange={(event) => onChange?.(event.target.files?.[0])}
          ref={input}
          type="file"
        />
        <Button onPress={() => input.current?.click()} size="sm" variant="alt">
          {buttonLabel}
        </Button>
        {hint && (
          <span className="hint" id={`${id}-hint`}>
            {hint}
          </span>
        )}
        {error && (
          <span className="err" id={`${id}-err`} role="alert">
            {error}
          </span>
        )}
      </div>
    </div>
  )
}
