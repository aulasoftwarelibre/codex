import { Card } from '@heroui/react'
import type { ReactNode } from 'react'

interface BookReviewStatsProperties {
  children: ReactNode
}

export function BookReviewStats({ children }: BookReviewStatsProperties) {
  return <Card>{children}</Card>
}
