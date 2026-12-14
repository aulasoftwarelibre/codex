import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { InputGroup, Kbd, TextField } from '@heroui/react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

function useController() {
  const router = useRouter()

  const onDoSearch = () => router.push('/search')

  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
        event.preventDefault()
        onDoSearch()
      }
    }

    document.addEventListener('keydown', handleKeyPress)

    return () => {
      document.removeEventListener('keydown', handleKeyPress)
    }
  })

  return { onDoSearch }
}

export function HeaderSearchInput() {
  const { onDoSearch } = useController()

  return (
    <TextField
      aria-label="Búsqueda rápida"
      className="max-w-full sm:max-w-[14rem] h-10 hidden md:flex"
      isReadOnly
      onClick={() => onDoSearch()}
    >
      <InputGroup className="h-full font-normal text-muted rounded-full overflow-hidden">
        <InputGroup.Prefix className="pl-3 flex items-center">
          <MagnifyingGlassIcon height={25} width={24} />
        </InputGroup.Prefix>
        <InputGroup.Input
          className="text-sm"
          placeholder="Búsqueda rápida..."
          type="search"
        />
        <InputGroup.Suffix className="pr-3 flex items-center">
          <Kbd>
            <Kbd.Abbr keyValue="command" />
            <Kbd.Content>K</Kbd.Content>
          </Kbd>
        </InputGroup.Suffix>
      </InputGroup>
    </TextField>
  )
}
