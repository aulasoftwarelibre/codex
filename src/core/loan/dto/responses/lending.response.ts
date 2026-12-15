export interface LendableBook {
  authors: string[]
  id: string
  isbn?: string
  title: string
}

export interface LendableMember {
  email: string
  id: string
  name: string
}
