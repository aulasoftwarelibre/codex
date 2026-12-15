import type { Metadata } from 'next'

export const SITE_NAME = 'Codex'

type OpenGraph = NonNullable<Metadata['openGraph']>

// A segment's openGraph replaces its parent's whole, so pages spread these
export const SITE_OPEN_GRAPH = {
  locale: 'es_ES',
  siteName: SITE_NAME,
} satisfies OpenGraph
