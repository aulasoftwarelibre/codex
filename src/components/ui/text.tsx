import type { ComponentProps } from 'react'

import { cx } from '@/lib/utils/cx'

const headingSizes = {
  hero: 'h1 text-hero',
  h1: 'h1',
  'h1-sm': 'h1 text-36',
  h2: 'h2',
  'h2-sm': 'h2 text-22',
  h3: 'h3',
  'h3-sm': 'h3 text-16',
}

type HeadingProperties = ComponentProps<'h1'> & {
  as: 'h1' | 'h2' | 'h3' | 'p'
  size?: keyof typeof headingSizes
}

export function Heading({
  as: Element,
  className,
  size = Element === 'p' ? 'h2' : Element,
  ...rest
}: HeadingProperties) {
  return <Element {...rest} className={cx(headingSizes[size], className)} />
}

const mutedSizes = {
  body: undefined,
  hint: 'text-12',
  small: 'text-13',
}

type MutedProperties = ComponentProps<'p'> & {
  as?: 'p' | 'span'
  size?: keyof typeof mutedSizes
}

export function Muted({
  as: Element = 'p',
  className,
  size = 'body',
  ...rest
}: MutedProperties) {
  return (
    <Element
      {...rest}
      className={cx('text-mut', mutedSizes[size], className)}
    />
  )
}
