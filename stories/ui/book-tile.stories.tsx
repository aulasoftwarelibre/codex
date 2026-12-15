import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import {
  BookGrid,
  BookTile,
  LoanRow,
  LoanRows,
  LoanStrip,
  LoansBar,
  LoanTile,
  ReviewRow,
} from '@/components/ui/book-tile'
import { Button } from '@/components/ui/button'
import { bothThemes } from './both-themes'

const book = {
  authors: ['Eric S. Raymond'],
  id: 'book-1',
  title: 'The Cathedral & the Bazaar',
}
const other = {
  authors: ['Richard M. Stallman'],
  id: 'book-2',
  title: 'Free Software, Free Society',
}

const meta = {
  component: BookTile,
  decorators: [bothThemes],
  title: 'UI/BookTile',
} satisfies Meta<typeof BookTile>

export default meta
type Story = StoryObj<typeof meta>

export const States: Story = {
  args: {
    book,
    href: '#',
    reviews: 0,
    status: { label: 'Disponible', tone: 'ok' },
  },
  render: () => (
    <div className="w-130">
      <BookGrid label="Libros">
        <BookTile
          action={
            <Button fullWidth size="sm">
              Pedir prestado
            </Button>
          }
          book={book}
          href="#"
          reviews={4}
          score={4.3}
          status={{ label: 'Disponible', tone: 'ok' }}
        />
        <BookTile
          action={
            <Button fullWidth size="sm" variant="alt">
              Devolver
            </Button>
          }
          book={other}
          href="#"
          onLoan
          reviews={0}
          status={{ label: 'Lo tienes tú', tone: 'out' }}
        />
        <BookTile
          book={{ ...book, id: 'book-3' }}
          borrower={{ name: 'Lucía Romero' }}
          href="#"
          note="Lo tiene Lucía desde el 3 nov"
          onLoan
          reviews={9}
          score={3.8}
          status={{ label: 'Prestado', tone: 'out' }}
        />
        <BookTile
          book={{ ...other, id: 'book-4' }}
          href="#"
          onLoan
          reviews={2}
          score={5}
          status={{ label: 'Prestado', tone: 'out' }}
        />
      </BookGrid>
    </div>
  ),
}

export const Loans: Story = {
  args: States.args,
  render: () => (
    <div className="flex w-130 flex-col gap-4">
      <LoanStrip
        summary="2 libros. Sin fecha de devolución."
        title="Tus préstamos"
      >
        <LoanTile
          action={
            <Button size="sm" variant="alt">
              Devolver
            </Button>
          }
          book={book}
          href="#"
          since="Lo tienes desde el 5 dic"
        />
        <LoanTile
          action={
            <Button size="sm" variant="alt">
              Devolver
            </Button>
          }
          book={other}
          href="#"
          since="Lo tienes desde el 27 nov"
        />
      </LoanStrip>
      <LoansBar
        books={[book, other]}
        href="#"
        summary="Tienes 2 libros prestados"
      />
    </div>
  ),
}

export const Rows: Story = {
  args: States.args,
  render: () => (
    <div className="w-130">
      <LoanRows>
        <LoanRow
          action={<Button size="sm">Devolver</Button>}
          book={book}
          detail="Eric S. Raymond · desde el 27 de noviembre"
          href="#"
        />
        <LoanRow
          book={other}
          detail="Richard M. Stallman · del 3 al 10 de noviembre"
          href="#"
        />
      </LoanRows>
    </div>
  ),
}

export const ReviewRows: Story = {
  args: {
    book,
    href: '#',
    reviews: 0,
    status: { label: 'Disponible', tone: 'ok' },
  },
  render: () => (
    <div className="w-130">
      <LoanRows>
        <ReviewRow
          actions={
            <>
              <Button size="sm" variant="alt">
                Editar
              </Button>
              <Button size="sm" variant="bad">
                Eliminar
              </Button>
            </>
          }
          book={other}
          href="#"
          score={5}
          title="Imprescindible para entender el porqué"
        />
        <ReviewRow
          book={book}
          href="#"
          score={3}
          title="Se hace largo al final"
        />
        <ReviewRow
          actions={
            <Button size="sm" variant="bad">
              Eliminar
            </Button>
          }
          book={{ id: 'book-3', title: 'Apuntes de Compiladores' }}
          score={4}
          title="De un libro dado de baja: sin enlace"
        />
      </LoanRows>
    </div>
  ),
}
