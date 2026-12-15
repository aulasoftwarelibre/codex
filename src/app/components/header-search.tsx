'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { useDebouncedCallback } from 'use-debounce'

import { SearchField } from '@/components/ui/search-field'

const CATALOG = '/books'

export function HeaderSearch() {
  const router = useRouter()
  const isCatalog = usePathname() === CATALOG
  const params = useSearchParams()
  const query = params.get('query') ?? ''
  const [shownQuery, setShownQuery] = useState(query)
  const [text, setText] = useState(query)
  const input = useRef<HTMLInputElement>(null)

  if (query !== shownQuery) {
    setShownQuery(query)
    if (query !== text.trim()) setText(query)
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

  /** On the catalog, the search keeps its filters and sort. */
  function addressFor(value: string) {
    const next = new URLSearchParams(isCatalog ? params : undefined)
    const words = value.trim()
    next.delete('shown')
    next.delete('query')
    if (words) next.set('query', words)
    const search = next.toString()

    return search ? `${CATALOG}?${search}` : CATALOG
  }

  const filter = useDebouncedCallback((value: string) => {
    if (value.trim() === query) return
    router.replace(addressFor(value), { scroll: false })
  }, 300)

  function change(value: string) {
    setText(value)
    if (isCatalog) filter(value)
  }

  function search() {
    filter.cancel()
    router.push(addressFor(text))
  }

  return (
    <SearchField
      enterKeyHint="search"
      inputRef={input}
      label="Buscar en el catálogo"
      onChange={change}
      onSubmit={search}
      placeholder="Busca por título, autor o ISBN"
      value={text}
      variant="header"
    />
  )
}
