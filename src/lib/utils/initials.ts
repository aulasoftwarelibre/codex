interface Person {
  email?: string
  name?: string | null
}

export function initials({ email = '', name }: Person) {
  const words = name?.trim().split(/\s+/).filter(Boolean) ?? []

  return (words.length > 0 ? words.slice(0, 2) : [email])
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase()
}
