import { redirect } from 'next/navigation'

interface PageParameters {
  id: string
}

export default async function Page(props: { params: Promise<PageParameters> }) {
  const { id } = await props.params

  redirect(`/admin/books?panel=${encodeURIComponent(id)}`)
}
