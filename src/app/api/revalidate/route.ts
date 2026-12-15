import { revalidateTag } from 'next/cache'
import { NextResponse } from 'next/server'

export async function POST(): Promise<NextResponse> {
  // Read at run time: the build writes "production" in place of `process.env.NODE_ENV`,
  // also for e2e tests
  const environment = Reflect.get(process.env, 'NODE_ENV')

  if (environment !== 'development' && environment !== 'test') {
    return new NextResponse(null, { status: 404 })
  }

  revalidateTag('books', { expire: 0 })
  revalidateTag('users', { expire: 0 })

  return NextResponse.json({ success: true })
}
