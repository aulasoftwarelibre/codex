import { redirect } from 'next/navigation'

interface PageParameters {
  id: string
}

export default async function Page(props: { params: Promise<PageParameters> }) {
  const params = await props.params

  const { id } = params

  return redirect(`/books/${id}/reviews`)
}
