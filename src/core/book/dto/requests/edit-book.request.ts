import type { DeepReadonly } from 'ts-essentials'

type EditBookPayload = {
  authors: string[]
  id: string
  /** Without it, the book has no ISBN. */
  isbn?: string
  title: string
}

type EditBookRequest = DeepReadonly<EditBookPayload>

const EditBookRequest = {
  with: (properties: EditBookPayload): EditBookRequest => properties,
}

export { EditBookRequest }
