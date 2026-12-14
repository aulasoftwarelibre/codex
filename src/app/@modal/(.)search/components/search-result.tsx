'use client'

import { Description, Label, ListBox } from '@heroui/react'
import { AddNoteBulkIcon } from '@heroui/shared-icons'
import { useEffect, useState } from 'react'

import type { BookResponse } from '@/core/book/dto/responses/book.response'
import { searchBooks } from '@/core/book/infrastructure/actions/search-books'

export interface SearchResultProperties {
  onSelectedBook: (book: BookResponse) => void
  query?: string
}

export function useController(properties: SearchResultProperties) {
  const { query = '' } = properties

  const [searchResult, setSearchResult] = useState<BookResponse[] | undefined>()

  useEffect(() => {
    const controller = new AbortController()

    searchBooks({ terms: query.split(' ') })
      .then((result) => setSearchResult(result))
      .catch(() => {})

    return () => {
      controller.abort()
    }
  }, [query])

  return { searchResult, ...properties }
}

export function SearchResult(properties: SearchResultProperties) {
  const { onSelectedBook, searchResult } = useController(properties)

  if (!searchResult || searchResult.length === 0) {
    return null
  }

  return (
    <div>
      <ListBox
        aria-label="Found books"
        items={searchResult}
        onAction={(key) => {
          const book = searchResult.find((b) => b.id === key)
          if (book) onSelectedBook(book)
        }}
      >
        {(book) => (
          <ListBox.Item id={book.id} key={book.id} textValue={book.title}>
            <AddNoteBulkIcon />
            <Label>{book.title.slice(0, 100)}</Label>
            <Description>{book.authors.join(', ')}</Description>
          </ListBox.Item>
        )}
      </ListBox>
    </div>
  )
}
