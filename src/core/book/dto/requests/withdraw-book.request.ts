import type { DeepReadonly } from 'ts-essentials'

type WithdrawBookRequest = DeepReadonly<{
  bookId: string
  note?: string
  reason: string
}>

const WithdrawBookRequest = {
  with: (properties: WithdrawBookRequest) => properties,
}

export { WithdrawBookRequest }
