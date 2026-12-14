import type { DeepReadonly } from 'ts-essentials'

type ReturnBookRequest = DeepReadonly<{
  bookId: string
  isAdmin: boolean
  userId: string
}>

const ReturnBookRequest = {
  with: (properties: ReturnBookRequest) => properties,
}

export { ReturnBookRequest }
