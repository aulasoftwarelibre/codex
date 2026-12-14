'use client'

import { useEffect } from 'react'

export function ScrollUp() {
  useEffect(() => {
    // scrollTo() may return a promise, which React would call as a cleanup
    window.document.scrollingElement?.scrollTo(0, 0)
  }, [])

  return null
}
