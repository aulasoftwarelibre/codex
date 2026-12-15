'use client'

import Image from 'next/image'
import { Link } from 'react-aria-components'

import { coverDesign, titleSize } from '@/components/ui/cover-design'
import { cx } from '@/lib/utils/cx'
import { initials } from '@/lib/utils/initials'

interface CoverBook {
  authors: readonly string[]
  id: string
  image?: string
  title: string
}

interface BookCoverProperties {
  book: CoverBook
  borrower?: { email?: string; name?: string | null }
  className?: string
  href?: string
  onLoan?: boolean
  /** Width on screen, as in the `sizes` of an image. */
  sizes?: string
  /** For an image not stored yet, such as a chosen file or one found online. */
  unoptimized?: boolean
}

export function BookCover({
  book,
  borrower,
  className,
  href,
  onLoan,
  sizes = '(max-width: 640px) 50vw, 280px',
  unoptimized,
}: BookCoverProperties) {
  const { layout, palette } = coverDesign(book.id)
  const size = titleSize(book.title)
  const classes = cx(
    'cv',
    !book.image && `cv-k${layout} cv-p${palette}`,
    onLoan && 'lent',
    className,
  )

  const content = (
    <>
      {book.image ? (
        <Image
          alt=""
          fill
          sizes={sizes}
          src={book.image}
          unoptimized={unoptimized}
        />
      ) : (
        <span className="cv-in">
          <span className={cx('cv-t', size !== 'm' && size)}>{book.title}</span>
          <span className="cv-a">{book.authors[0]}</span>
        </span>
      )}
      {borrower && <span className="cv-who">{initials(borrower)}</span>}
    </>
  )

  return href ? (
    <Link aria-label={book.title} className={classes} href={href}>
      {content}
    </Link>
  ) : (
    <div aria-label={book.title} className={classes} role="img">
      {content}
    </div>
  )
}

interface MiniCoverProperties {
  book: Pick<CoverBook, 'id' | 'image'>
  className?: string
}

/** Decorative: the title goes next to it. */
export function MiniCover({ book, className }: MiniCoverProperties) {
  return (
    <span
      aria-hidden="true"
      className={cx('mini', `cv-p${coverDesign(book.id).palette}`, className)}
    >
      {book.image && <Image alt="" fill sizes="36px" src={book.image} />}
    </span>
  )
}
