import { type NextRequest, NextResponse } from 'next/server'

import { auth } from '@/lib/auth/auth'

export async function proxy(request: NextRequest) {
  const session = await auth.api.getSession({
    headers: request.headers,
  })

  const { pathname } = request.nextUrl

  const accessControl = [
    { path: /^\/admin/, roles: ['ROLE_ADMIN'] },
    { path: /^\/books\/?$/, roles: ['PUBLIC_ACCESS'] },
    { path: /^\/books\/new/, roles: ['ROLE_ADMIN'] },
    { path: /^\/books\/\w+\/edit/, roles: ['ROLE_ADMIN'] },
    { path: /^\/scan/, roles: ['IS_AUTHENTICATED'] },
    { path: /^\/settings/, roles: ['IS_AUTHENTICATED'] },
    { path: /^\//, roles: ['PUBLIC_ACCESS'] },
  ]

  for (const rule of accessControl) {
    if (rule.path.test(pathname)) {
      if (rule.roles.includes('PUBLIC_ACCESS')) {
        return NextResponse.next()
      }

      if (!session) {
        return NextResponse.redirect(new URL('/signin', request.url))
      }

      if (rule.roles.includes('IS_AUTHENTICATED')) {
        return NextResponse.next()
      }

      // Check specific roles
      const userRoles = (session.user as { roles?: string[] }).roles || []
      const hasRole = rule.roles.some((role) => userRoles.includes(role))

      if (!hasRole) {
        return NextResponse.redirect(new URL('/', request.url))
      }

      return NextResponse.next()
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico and apple-touch-icon.png, asked for without the page
     * - what the installed app needs: icons, service worker and manifest
     */
    '/((?!api|_next/static|_next/image|favicon.ico|apple-touch-icon.png|icons/|sw.js|manifest.webmanifest).*)',
  ],
}
