'use client'

import { useState } from 'react'

import { cx } from '@/lib/utils/cx'
import { initials } from '@/lib/utils/initials'

interface AvatarProperties {
  className?: string
  email?: string
  image?: string | null
  name?: string | null
  size?: 's' | 'm' | 'l'
}

// Without d=404 Gravatar answers with a generic picture instead of an error
function pictureOf(image: string) {
  if (!URL.canParse(image)) return image

  const url = new URL(image)
  if (!/(^|\.)gravatar\.com$/.test(url.hostname)) return image

  url.searchParams.set('d', '404')
  url.searchParams.set('s', '144')
  return url.href
}

/** Decorative: say who the person is next to it or in the control around it. */
export function Avatar({
  className,
  email,
  image,
  name,
  size = 'm',
}: AvatarProperties) {
  const [failed, setFailed] = useState<string>()
  const picture = image ? pictureOf(image) : undefined

  return (
    <span
      aria-hidden="true"
      className={cx('av', size !== 'm' && size, className)}
    >
      {picture && picture !== failed ? (
        // biome-ignore lint/performance/noImgElement: any host, and tiny
        <img
          alt=""
          onError={() => setFailed(picture)}
          ref={(element) => {
            // The error may come before React listens to it
            if (element?.complete && element.naturalWidth === 0)
              setFailed(picture)
          }}
          src={picture}
        />
      ) : (
        initials({ email, name })
      )}
    </span>
  )
}
