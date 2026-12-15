import type { ReactNode } from 'react'

import { cx } from '@/lib/utils/cx'

interface StatusLabelProperties {
  children: ReactNode
  className?: string
  dot?: boolean
  tone?: 'neutral' | 'ok' | 'out'
}

export function StatusLabel({
  children,
  className,
  dot = true,
  tone = 'neutral',
}: StatusLabelProperties) {
  return (
    <span
      className={cx(
        'st',
        tone !== 'neutral' && tone,
        !dot && 'plain',
        className,
      )}
    >
      {children}
    </span>
  )
}
