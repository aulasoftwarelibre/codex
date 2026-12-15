'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { SearchField } from '@/components/ui/search-field'

export function HeaderSearch() {
  const router = useRouter()
  const query = useSearchParams().get('query') ?? ''
  const [shownQuery, setShownQuery] = useState(query)
  const [text, setText] = useState(query)
  const input = useRef<HTMLInputElement>(null)

  if (query !== shownQuery) {
    setShownQuery(query)
    setText(query)
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        !event.altKey &&
        !event.shiftKey &&
        event.key.toLowerCase() === 'k'
      ) {
        event.preventDefault()
        input.current?.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  function search() {
    const words = text.trim()
    router.push(words ? `/search?query=${encodeURIComponent(words)}` : '/books')
  }

  return (
    <SearchField
      enterKeyHint="search"
      inputRef={input}
      label="Buscar en el catálogo"
      onChange={setText}
      onSubmit={search}
      placeholder="Busca por título, autor o ISBN"
      value={text}
      variant="header"
    />
  )
}
