import type { ReactNode } from 'react'

import { Avatar } from '@/components/ui/avatar'
import { Stars } from '@/components/ui/rating'
import { Heading, Muted } from '@/components/ui/text'

interface ReviewProperties {
  /** Buttons at the end of the first line. */
  actions?: ReactNode
  author: { image?: string | null; name: string }
  /** Already written, as "2 de septiembre de 2026". */
  date: string
  score: number
  text: string
  title: string
}

export function Review({
  actions,
  author,
  date,
  score,
  text,
  title,
}: ReviewProperties) {
  return (
    <article className="rv">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Avatar image={author.image} name={author.name} size="s" />
          <b>{author.name}</b>
          <Muted as="span" size="small">
            {date}
          </Muted>
        </div>
        {actions}
      </div>
      <Stars value={score} />
      <Heading as="h3">{title}</Heading>
      <p className="rv-text">{text}</p>
    </article>
  )
}
