import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useState } from 'react'

import { BookCover, MiniCover } from '@/components/ui/book-cover'
import { Button } from '@/components/ui/button'
import { type Column, DataTable } from '@/components/ui/data-table'
import { TextField } from '@/components/ui/fields'
import { Form, SubmitButton } from '@/components/ui/form'
import { Pagination } from '@/components/ui/pagination'
import {
  PanelActions,
  PanelLayout,
  SidePanel,
} from '@/components/ui/side-panel'
import { StatusLabel } from '@/components/ui/status-label'
import { Muted } from '@/components/ui/text'
import { Who } from '@/components/ui/who'

const meta = {
  parameters: { layout: 'fullscreen' },
  title: 'UI/SidePanel',
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const books = [
  {
    authors: 'Robert C. Martin',
    id: 'b1',
    isbn: '978-0-13-235088-4',
    title: 'Clean Code',
  },
  {
    authors: 'Eric Evans',
    id: 'b2',
    isbn: '978-0-321-12521-7',
    title: 'Domain-Driven Design',
  },
  {
    authors: 'Linus Torvalds, David Diamond',
    id: 'b3',
    isbn: '978-0-06-662073-2',
    title: 'Just for Fun',
  },
]
type Book = (typeof books)[number]

function Example({ initial }: { initial?: Book }) {
  const [book, setBook] = useState(initial)
  const [page, setPage] = useState(1)
  const close = () => setBook(undefined)

  const edit = (row: Book) => (
    <Button
      aria-label={`Editar ${row.title}`}
      onPress={() => setBook(row)}
      size="sm"
      variant="alt"
    >
      Editar
    </Button>
  )
  const columns: Column<Book>[] = [
    {
      cell: (row) => (
        <Who
          details={[row.authors]}
          media={<MiniCover book={row} />}
          title={row.title}
          variant="book"
        />
      ),
      header: 'Libro',
      id: 'book',
      isRowHeader: true,
      width: '45%',
    },
    { cell: (row) => row.isbn, header: 'ISBN', id: 'isbn' },
    {
      cell: () => <StatusLabel tone="ok">Disponible</StatusLabel>,
      header: 'Estado',
      id: 'status',
    },
    { align: 'end', cell: edit, header: 'Acciones', id: 'actions' },
  ]

  return (
    <div className="min-h-screen bg-bg p-12 tablet:p-7 phone:p-4">
      <PanelLayout
        panel={
          <SidePanel
            isOpen={!!book}
            key={book?.id}
            onClose={close}
            title="Editar libro"
          >
            {book && (
              <Form action={close}>
                <div className="flex gap-4">
                  <BookCover
                    book={{ ...book, authors: [book.authors] }}
                    className="w-24 flex-none"
                  />
                  <div className="flex flex-col items-start gap-2">
                    <span className="text-13 font-semibold">Portada</span>
                    <Button size="sm" variant="alt">
                      Cambiar
                    </Button>
                    <Muted size="hint">
                      JPEG, PNG o WebP, o una foto hecha con el móvil
                    </Muted>
                  </div>
                </div>
                <TextField
                  action={
                    <Button size="sm" variant="alt">
                      Buscar datos
                    </Button>
                  }
                  defaultValue={book.isbn}
                  label="ISBN"
                  name="isbn"
                />
                <TextField
                  defaultValue={book.title}
                  label="Título"
                  name="title"
                />
                <TextField
                  defaultValue={book.authors}
                  hint="Separados por comas"
                  label="Autores"
                  name="authors"
                />
                <PanelActions>
                  <Button onPress={close} size="sm" variant="alt">
                    Cancelar
                  </Button>
                  <SubmitButton size="sm">Guardar</SubmitButton>
                </PanelActions>
                <div className="flex flex-col items-start gap-2 border-t border-line pt-4">
                  <b>Dar de baja</b>
                  <Muted size="hint">
                    Sale del catálogo, conserva préstamos y reseñas, y se puede
                    restaurar.
                  </Muted>
                  <Button size="sm" variant="bad">
                    Dar de baja este libro
                  </Button>
                </div>
              </Form>
            )}
          </SidePanel>
        }
      >
        <DataTable
          card={(row) => (
            <>
              <Who
                details={[row.authors, row.isbn]}
                media={<MiniCover book={row} />}
                title={row.title}
                variant="book"
              />
              <div>
                <StatusLabel tone="ok">Disponible</StatusLabel>
              </div>
              {edit(row)}
            </>
          )}
          columns={columns}
          empty="Ningún libro coincide"
          label="Libros"
          rows={books}
        />
        <Pagination onChange={setPage} page={page} pageSize={3} total={9} />
      </PanelLayout>
    </div>
  )
}

/** A column over 900 px, over the page up to 900 px, and all of it up to 640 px. */
export const Open: Story = { render: () => <Example initial={books[0]} /> }

export const Closed: Story = { render: () => <Example /> }
