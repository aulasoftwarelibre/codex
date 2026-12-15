import { redirect } from 'next/navigation'

interface PageProperties {
  searchParams: Promise<{ query?: string }>
}

/** Old search links lead to the catalog with the same query. */
export default async function Page({ searchParams }: PageProperties) {
  const { query } = await searchParams

  return redirect(
    query ? `/books?query=${encodeURIComponent(query)}` : '/books',
  )
}
