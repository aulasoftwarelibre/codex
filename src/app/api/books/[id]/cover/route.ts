import { container } from '@/lib/container'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params
  const cover = await container.findBookCover.with(id)

  if (!cover) {
    return new Response(null, { status: 404 })
  }

  return new Response(Buffer.from(cover.data), {
    headers: {
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Content-Type': cover.contentType,
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
