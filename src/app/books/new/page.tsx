import type { Metadata } from 'next'

import { BookRegistration } from '@/app/books/components/book-registration'

export const metadata: Metadata = {
  description: 'Biblioteca del Aula de Software Libre',
  title: 'Añadir un nuevo libro | Codex',
}

export default async function Page() {
  return (
    <main className="flex flex-col gap-6">
      <BookRegistration />
    </main>
  )
}
