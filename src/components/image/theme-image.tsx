'use client'

import Image, { type ImageProps } from 'next/image'

import { useTheme } from '@/lib/hooks/use-theme'

type ThemeImageProperties = Omit<ImageProps, 'src'> & {
  srcDark: string
  srcLight: string
}

export function ThemeImage(properties: ThemeImageProperties) {
  const { isDark, mounted } = useTheme()
  const { alt, srcDark, srcLight, ...rest } = properties

  if (!mounted)
    return (
      <Image
        alt={alt}
        {...rest}
        src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
      />
    )

  if (!isDark) {
    return <Image alt={alt} {...rest} src={srcLight} />
  }

  return <Image alt={alt} {...rest} src={srcDark} />
}
