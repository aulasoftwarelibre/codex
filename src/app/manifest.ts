import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    background_color: '#f6f6f3',
    description: 'Biblioteca del Aula de Software Libre',
    display: 'standalone',
    icons: [
      { sizes: '192x192', src: '/icons/icon-192.png', type: 'image/png' },
      { sizes: '512x512', src: '/icons/icon-512.png', type: 'image/png' },
      {
        purpose: 'maskable',
        sizes: '192x192',
        src: '/icons/maskable-192.png',
        type: 'image/png',
      },
      {
        purpose: 'maskable',
        sizes: '512x512',
        src: '/icons/maskable-512.png',
        type: 'image/png',
      },
    ],
    id: '/',
    lang: 'es',
    name: 'Codex',
    scope: '/',
    short_name: 'Codex',
    shortcuts: [
      {
        icons: [
          { sizes: '96x96', src: '/icons/scan-96.png', type: 'image/png' },
        ],
        name: 'Escanear',
        short_name: 'Escanear',
        url: '/scan',
      },
    ],
    start_url: '/books',
    theme_color: '#ffffff',
  }
}
