'use client'

import type { ReactNode } from 'react'
import {
  Cell,
  Column as RACColumn,
  Row,
  Table,
  TableBody,
  TableHeader,
} from 'react-aria-components'

import { Card } from '@/components/ui/card'
import { cx } from '@/lib/utils/cx'

export interface Column<T> {
  align?: 'end'
  cell: (row: T) => ReactNode
  header: string
  id: string
  /** The cell that names the row. One column needs it. */
  isRowHeader?: boolean
  /** A part of the table, like `34%`. */
  width?: string
}

interface DataTableProperties<T> {
  /** The same row on phones. */
  card: (row: T) => ReactNode
  columns: readonly Column<T>[]
  empty: string
  label: string
  /** In pixels: with less space, the table scrolls sideways. */
  minWidth?: number
  rows: readonly T[]
}

/** A table that becomes a list of cards on phones. */
export function DataTable<T extends { id: string }>({
  card,
  columns,
  empty,
  label,
  minWidth = 720,
  rows,
}: DataTableProperties<T>) {
  if (rows.length === 0) return <Card className="t-none">{empty}</Card>

  return (
    <>
      <Card className="t-box">
        <Table aria-label={label} className="t" style={{ minWidth }}>
          <TableHeader>
            {columns.map(({ align, header, id, isRowHeader, width }) => (
              <RACColumn
                className={cx(align)}
                id={id}
                isRowHeader={isRowHeader}
                key={id}
                style={{ width }}
              >
                {header}
              </RACColumn>
            ))}
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <Row id={row.id} key={row.id}>
                {columns.map(({ align, cell, id }) => (
                  <Cell className={cx(align)} key={id}>
                    {cell(row)}
                  </Cell>
                ))}
              </Row>
            ))}
          </TableBody>
        </Table>
      </Card>
      <ul aria-label={label} className="ml">
        {rows.map((row) => (
          <li className="mi-c" key={row.id}>
            {card(row)}
          </li>
        ))}
      </ul>
    </>
  )
}
