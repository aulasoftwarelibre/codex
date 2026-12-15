import type { ReactNode } from 'react'

/** A plain list inside a card, one item per row. */
export function Rows({
  children,
  label,
}: {
  children: ReactNode
  label?: string
}) {
  return (
    <ul aria-label={label} className="lr-list">
      {children}
    </ul>
  )
}

interface RowProperties {
  /** What can be done with the item, if anything. */
  actions?: ReactNode
  /** Dates, counts. */
  detail: string
  title: string
}

export function Row({ actions, detail, title }: RowProperties) {
  return (
    <li className="lr">
      <div className="lr-t">
        <b>{title}</b>
        <p>{detail}</p>
      </div>
      {actions}
    </li>
  )
}
