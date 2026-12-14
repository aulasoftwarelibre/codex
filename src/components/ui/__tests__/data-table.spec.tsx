import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { Button } from '@/components/ui/button'
import { type Column, DataTable } from '@/components/ui/data-table'
import { Pagination } from '@/components/ui/pagination'

afterEach(cleanup)

interface Book {
  id: string
  isbn: string
  title: string
}

const books: Book[] = [
  { id: 'b1', isbn: '978-1', title: 'Hackers' },
  { id: 'b2', isbn: '978-2', title: 'Pro Git' },
]

function Books({
  onEdit = () => {},
  rows = books,
}: {
  onEdit?: (id: string) => void
  rows?: Book[]
}) {
  const edit = (book: Book) => (
    <Button onPress={() => onEdit(book.id)}>Editar {book.title}</Button>
  )
  const columns: Column<Book>[] = [
    {
      cell: (book) => book.title,
      header: 'Libro',
      id: 'title',
      isRowHeader: true,
    },
    { cell: (book) => book.isbn, header: 'ISBN', id: 'isbn' },
    { align: 'end', cell: edit, header: 'Acciones', id: 'actions' },
  ]

  return (
    <DataTable
      card={(book) => (
        <>
          {book.title}
          {edit(book)}
        </>
      )}
      columns={columns}
      empty="Ningún libro coincide"
      label="Libros"
      rows={rows}
    />
  )
}

describe('DataTable', () => {
  it('names each row by its header column', () => {
    render(<Books />)
    const table = within(screen.getByRole('grid', { name: 'Libros' }))

    expect(
      table.getAllByRole('columnheader').map((column) => column.textContent),
    ).toEqual(['Libro', 'ISBN', 'Acciones'])
    const row = within(table.getByRole('row', { name: 'Pro Git' }))
    expect(row.getByRole('rowheader').textContent).toBe('Pro Git')
    expect(row.getByText('978-2')).toBeTruthy()
  })

  it('has the same rows as a list of cards', () => {
    render(<Books />)
    const list = within(screen.getByRole('list', { name: 'Libros' }))

    expect(list.getAllByRole('listitem')).toHaveLength(2)
    expect(list.getByRole('button', { name: 'Editar Hackers' })).toBeTruthy()
  })

  it('reaches the buttons of a row with the keyboard', async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    render(<Books onEdit={onEdit} />)

    await user.tab()
    await user.keyboard('{ArrowDown}{ArrowLeft}{Enter}')

    expect(onEdit).toHaveBeenCalledWith('b2')
  })

  it('follows changes in the cells although the rows are the same', async () => {
    const before = vi.fn()
    const after = vi.fn()
    const { rerender } = render(<Books onEdit={before} />)
    rerender(<Books onEdit={after} />)

    const table = within(screen.getByRole('grid', { name: 'Libros' }))
    await userEvent.click(table.getByRole('button', { name: 'Editar Hackers' }))

    expect(after).toHaveBeenCalledWith('b1')
    expect(before).not.toHaveBeenCalled()
  })

  it('says when there are no rows', () => {
    render(<Books rows={[]} />)

    expect(screen.getAllByText('Ningún libro coincide')).toHaveLength(1)
    expect(screen.queryByRole('grid')).toBeNull()
  })
})

describe('Pagination', () => {
  it('says which rows are shown and moves between pages', async () => {
    const onChange = vi.fn()
    render(<Pagination onChange={onChange} page={2} total={45} />)

    expect(screen.getByRole('status').textContent).toBe('21 a 40 de 45')
    await userEvent.click(screen.getByRole('button', { name: 'Anterior' }))
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))

    expect(onChange.mock.calls).toEqual([[1], [3]])
  })

  it('stops at the first and the last page', () => {
    const { rerender } = render(
      <Pagination onChange={() => {}} page={1} total={21} />,
    )
    const isDisabled = (name: string) =>
      screen.getByRole<HTMLButtonElement>('button', { name }).disabled

    expect(isDisabled('Anterior')).toBe(true)
    expect(isDisabled('Siguiente')).toBe(false)

    rerender(<Pagination onChange={() => {}} page={2} total={21} />)

    expect(screen.getByRole('status').textContent).toBe('21 a 21 de 21')
    expect(isDisabled('Anterior')).toBe(false)
    expect(isDisabled('Siguiente')).toBe(true)
  })

  it('has no buttons when everything fits in a page', () => {
    render(<Pagination onChange={() => {}} page={1} total={20} />)

    expect(screen.getByRole('status').textContent).toBe('1 a 20 de 20')
    expect(screen.queryByRole('button')).toBeNull()
  })
})
