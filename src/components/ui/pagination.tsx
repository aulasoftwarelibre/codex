'use client'

import { Button } from '@/components/ui/button'

interface PaginationProperties {
  onChange: (page: number) => void
  /** From 1. */
  page: number
  pageSize?: number
  total: number
}

export function Pagination({
  onChange,
  page,
  pageSize = 20,
  total,
}: PaginationProperties) {
  if (total === 0) return null

  const pages = Math.ceil(total / pageSize)
  const first = (page - 1) * pageSize + 1
  const last = Math.min(page * pageSize, total)

  return (
    <nav aria-label="Paginación" className="pages">
      <span role="status">
        {first} a {last} de {total}
      </span>
      {pages > 1 && (
        <div>
          <Button
            isDisabled={page <= 1}
            onPress={() => onChange(page - 1)}
            size="sm"
            variant="alt"
          >
            Anterior
          </Button>
          <Button
            isDisabled={page >= pages}
            onPress={() => onChange(page + 1)}
            size="sm"
            variant="alt"
          >
            Siguiente
          </Button>
        </div>
      )}
    </nav>
  )
}
