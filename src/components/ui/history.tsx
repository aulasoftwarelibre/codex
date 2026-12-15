import { cx } from '@/lib/utils/cx'

export interface HistoryEntry {
  /** Still going on: it gets the warning colour. */
  current?: boolean
  detail: string
  id: string
  title: string
}

interface HistoryProperties {
  entries: readonly HistoryEntry[]
  label?: string
}

/** A timeline, newest first. */
export function History({ entries, label }: HistoryProperties) {
  return (
    <ul aria-label={label} className="hist">
      {entries.map(({ current, detail, id, title }) => (
        <li className={cx(current && 'now')} key={id}>
          <div>
            <b>{title}</b>
            <p className="hist-d">{detail}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}
