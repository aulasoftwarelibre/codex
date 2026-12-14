import type { DeepReadonly } from 'ts-essentials'

type CreateBookRequest = DeepReadonly<{
  authors: string[]
  id: string
  isbn?: string
  title: string
}>

const CreateBookRequest = {
  with: (properties: CreateBookRequest) => properties,
}

export { CreateBookRequest }
