import { Card } from '@heroui/react'
import { notFound } from 'next/navigation'

import { BookViewForm } from '@/app/books/components/book-view-form'
import { findBook } from '@/core/book/infrastructure/actions/find-book'

interface PageParameters {
  id: string
}

export default async function Page(props: { params: Promise<PageParameters> }) {
  const params = await props.params
  const book = await findBook(params.id)

  if (!book) {
    return notFound()
  }

  return (
    <main>
      <Card className="grid grid-cols-1 items-start p-4 lg:grid-cols-3 xl:grid-cols-4">
        <Card.Header>
          <h1 className="text-2xl font-extrabold">Editar libro</h1>
        </Card.Header>
        <Card.Content className="col-span-1 lg:col-span-2 xl:col-span-3">
          <BookViewForm book={book} />
        </Card.Content>
      </Card>
    </main>
  )
}
