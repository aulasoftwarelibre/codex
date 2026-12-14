import { revalidateTag } from 'next/cache'
import { NextResponse } from 'next/server'

export async function POST(): Promise<NextResponse> {
  revalidateTag('books', { expire: 0 })
  revalidateTag('users', { expire: 0 })

  return NextResponse.json({ success: true })
}
