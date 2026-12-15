import { redirect } from 'next/navigation'

export default function Page() {
  redirect('/admin/books?panel=new')
}
