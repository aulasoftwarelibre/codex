import type { ComponentPropsWithRef, ElementType } from 'react'

import { cx } from '@/lib/utils/cx'

type CardProperties<T extends ElementType> = { as?: T } & Omit<
  ComponentPropsWithRef<T>,
  'as'
>

export function Card<T extends ElementType = 'div'>({
  as,
  className,
  ...rest
}: CardProperties<T>) {
  const Element: ElementType = as ?? 'div'

  return <Element {...rest} className={cx('box', className)} />
}
