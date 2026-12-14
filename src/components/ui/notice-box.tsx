import type { ReactNode } from 'react'

import { Icon } from '@/components/ui/icon'
import { cx } from '@/lib/utils/cx'

interface NoticeBoxProperties {
  children: ReactNode
  className?: string
}

export function NoticeBox({ children, className }: NoticeBoxProperties) {
  return (
    <div className={cx('note', className)}>
      <Icon name="alert" />
      <div>{children}</div>
    </div>
  )
}
