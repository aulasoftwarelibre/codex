'use client'

import { InputGroup, Kbd, Modal, TextField } from '@heroui/react'
import { SearchIcon } from '@heroui/shared-icons'
import {
  usePathname,
  useSearchParams,
} from 'next/dist/client/components/navigation'
import { useRouter } from 'next/navigation'
import { Suspense } from 'react'
import { useDebouncedCallback } from 'use-debounce'
import { SearchResult } from '@/app/@modal/(.)search/components/search-result'
import type { BookResponse } from '@/core/book/dto/responses/book.response'

export function useController() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParameters = useSearchParams()

  const handleSearch = useDebouncedCallback((term: string) => {
    const parameters = new URLSearchParams(searchParameters)

    if (term) {
      parameters.set('query', term)
    } else {
      parameters.delete('query')
    }

    router.replace(`${pathname}?${parameters.toString()}`)
  }, 200)

  const onClose = () => {
    router.back()
  }

  const onSelectedBook = (book: BookResponse) => {
    router.back()
    setTimeout(() => router.push(`/books/${book.id}`), 100)
  }

  return {
    handleSearch,
    modal: { onClose, onSelectedBook },
    query: searchParameters.get('query')?.toString(),
  }
}

export function SearchModal() {
  const {
    handleSearch,
    modal: { onClose, onSelectedBook },
    query,
  } = useController()

  return (
    <div>
      <Modal>
        <Modal.Backdrop isOpen onOpenChange={(isOpen) => !isOpen && onClose()}>
          <Modal.Container placement="top" size="lg">
            <Modal.Dialog aria-label="Buscar libro">
              {() => (
                <Modal.Body className="w-full p-0">
                  <TextField aria-label="Buscar libro" defaultValue={query}>
                    <InputGroup>
                      <InputGroup.Prefix>
                        <SearchIcon />
                      </InputGroup.Prefix>
                      <InputGroup.Input
                        autoFocus
                        onChange={(e) => handleSearch(e.target.value)}
                        placeholder="Buscar libro"
                      />
                      <InputGroup.Suffix>
                        <Kbd>
                          <Kbd.Abbr keyValue="escape" />
                        </Kbd>
                      </InputGroup.Suffix>
                    </InputGroup>
                  </TextField>
                  <Suspense fallback={<>Loading...</>}>
                    <SearchResult
                      onSelectedBook={onSelectedBook}
                      query={query}
                    />
                  </Suspense>
                </Modal.Body>
              )}
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </div>
  )
}
