import { env } from 'node:process'
import { revalidateTag } from 'next/cache'
import { NextResponse } from 'next/server'

export async function POST(): Promise<NextResponse> {
  // Not `process.env`: the build replaces it with "production", also in e2e tests
  if (env.NODE_ENV !== 'development' && env.NODE_ENV !== 'test') {
    return new NextResponse(null, { status: 404 })
  }

  revalidateTag('books', { expire: 0 })
  revalidateTag('users', { expire: 0 })

  return NextResponse.json({ success: true })
}
