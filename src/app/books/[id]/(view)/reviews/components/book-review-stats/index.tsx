import { Card } from '@heroui/card'
import type { ReactNode } from 'react'

interface BookReviewStatsProperties {
  children: ReactNode
}

export function BookReviewStats({ children }: BookReviewStatsProperties) {
  return <Card shadow="sm">{children}</Card>
}
