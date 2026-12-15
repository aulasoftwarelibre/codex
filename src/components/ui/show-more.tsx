'use client'

import { type ReactNode, useState } from 'react'

import { Button, TextButton } from '@/components/ui/button'

interface ShowMoreProperties<T> {
  /** Draws the items shown so far. */
  children: (shown: readonly T[]) => ReactNode
  /** How many are shown before asking for the rest. */
  first: number
  items: readonly T[]
  /** The text of the control, from how many are hidden and how many there are. */
  label: (hidden: number, total: number) => string
  variant?: 'alt' | 'link'
}

/** The first items of a list, and a control that shows the rest. */
export function ShowMore<T>({
  children,
  first,
  items,
  label,
  variant = 'alt',
}: ShowMoreProperties<T>) {
  const [isOpen, setOpen] = useState(false)
  const hidden = isOpen ? 0 : Math.max(items.length - first, 0)

  return (
    <>
      {children(hidden > 0 ? items.slice(0, first) : items)}
      {hidden > 0 &&
        (variant === 'link' ? (
          <div>
            <TextButton onPress={() => setOpen(true)}>
              {label(hidden, items.length)}
            </TextButton>
          </div>
        ) : (
          <Button
            className="self-start"
            onPress={() => setOpen(true)}
            variant="alt"
          >
            {label(hidden, items.length)}
          </Button>
        ))}
    </>
  )
}
