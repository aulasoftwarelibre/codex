/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: process.env.DEV_ORIGINS?.split(','),
  experimental: {
    serverActions: {
      // The production image sets it at start-up: src/lib/settings/start.ts
      allowedOrigins: process.env.BETTER_AUTH_URL
        ? [new URL(process.env.BETTER_AUTH_URL).host]
        : [],
    },
  },
  images: {
    localPatterns: [
      { pathname: '/api/books/*/cover' },
      { pathname: '/images/**' },
    ],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'gravatar.com',
      },
      ...(process.env.NODE_ENV === 'test'
        ? [
            {
              protocol: 'http',
              hostname: 'localhost',
            },
          ]
        : []),
    ],
  },
  output: 'standalone',
  async headers() {
    return [
      {
        // Explicit, so that no proxy in front can take the camera from Codex
        headers: [{ key: 'Permissions-Policy', value: 'camera=(self)' }],
        source: '/:path*',
      },
      {
        // A new version reaches the installed app without reinstalling it
        headers: [{ key: 'Cache-Control', value: 'no-cache' }],
        source: '/sw.js',
      },
      ...['/icons/:path*', '/favicon.ico', '/apple-touch-icon.png'].map(
        (source) => ({
          // Not immutable: the names stay when the brand changes
          headers: [{ key: 'Cache-Control', value: 'public, max-age=86400' }],
          source,
        }),
      ),
    ]
  },
  async rewrites() {
    // Where crawlers look for it without reading the page
    return [
      { destination: '/icons/apple-180.png', source: '/apple-touch-icon.png' },
    ]
  },
  async redirects() {
    return [
      { destination: '/signin', permanent: true, source: '/verify' },
      { destination: '/', permanent: true, source: '/signout' },
      // The book page had a tab for each
      {
        destination: '/books/:id',
        permanent: true,
        source: '/books/:id/reviews',
      },
      {
        destination: '/books/:id',
        permanent: true,
        source: '/books/:id/loans',
      },
    ]
  },
}

module.exports = nextConfig
