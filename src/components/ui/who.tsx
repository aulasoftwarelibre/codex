import type { ReactNode } from 'react'

interface WhoProperties {
  /** A button at the end of the line. */
  action?: ReactNode
  /** Each one in its own line. */
  details?: readonly string[]
  /** An avatar or a small cover. */
  media: ReactNode
  title: string
  variant?: 'book' | 'person'
}

/** A person or a book in a list, with its picture. */
export function Who({
  action,
  details = [],
  media,
  title,
  variant = 'person',
}: WhoProperties) {
  return (
    <div className="who">
      {media}
      <div>
        <b className={variant === 'book' ? 'font-serif text-16' : undefined}>
          {title}
        </b>
        {details.map((detail) => (
          <small key={detail}>{detail}</small>
        ))}
      </div>
      {action}
    </div>
  )
}
