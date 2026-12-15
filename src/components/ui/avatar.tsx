'use client'

import { useState } from 'react'
import { Button, type ButtonProps } from 'react-aria-components'

import { Icon, type IconName } from '@/components/ui/icon'
import { cx } from '@/lib/utils/cx'
import { initials } from '@/lib/utils/initials'

interface AvatarProperties {
  className?: string
  email?: string
  /** Drawn instead of the picture and the initials. */
  icon?: IconName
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
  icon,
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
      {icon ? (
        <Icon name={icon} size={22} />
      ) : picture && picture !== failed ? (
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

type AvatarButtonProperties = Omit<
  ButtonProps,
  'aria-label' | 'children' | 'className' | 'name' | 'render' | 'style'
> &
  Omit<AvatarProperties, 'className'> & { label: string }

export function AvatarButton({
  email,
  image,
  label,
  name,
  size,
  ...rest
}: AvatarButtonProperties) {
  return (
    <Button {...rest} aria-label={label} className="av-b">
      <Avatar email={email} image={image} name={name} size={size} />
    </Button>
  )
}
