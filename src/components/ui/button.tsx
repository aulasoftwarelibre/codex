'use client'

import {
  type ButtonProps,
  type LinkProps,
  Button as RACButton,
  Link as RACLink,
} from 'react-aria-components'

import { Icon, type IconName } from '@/components/ui/icon'
import { cx } from '@/lib/utils/cx'

interface Look {
  className?: string
  fullWidth?: boolean
  size?: 'md' | 'sm'
  /** `link`: looks like a link, for a minor action. */
  variant?: 'primary' | 'alt' | 'bad' | 'danger' | 'link'
}

function look({ className, fullWidth, size, variant }: Look) {
  if (variant === 'link') return cx('lnk', className)

  return cx(
    'btn',
    size === 'sm' && 'sm',
    variant !== 'primary' && variant,
    fullWidth && 'w-full',
    className,
  )
}

export type ButtonProperties = Omit<ButtonProps, 'className' | 'style'> & Look

export function Button({
  className,
  fullWidth,
  size,
  variant,
  ...rest
}: ButtonProperties) {
  return (
    <RACButton
      {...rest}
      className={look({ className, fullWidth, size, variant })}
    />
  )
}

export type LinkButtonProperties = Omit<LinkProps, 'className' | 'style'> & Look

export function LinkButton({
  className,
  fullWidth,
  size,
  variant,
  ...rest
}: LinkButtonProperties) {
  return (
    <RACLink
      {...rest}
      className={look({ className, fullWidth, size, variant })}
    />
  )
}

interface IconLook {
  className?: string
  icon: IconName
  label: string
}

export type IconButtonProperties = Omit<
  ButtonProps,
  'aria-label' | 'children' | 'className' | 'style'
> &
  IconLook

export function IconButton({
  className,
  icon,
  label,
  ...rest
}: IconButtonProperties) {
  return (
    <RACButton {...rest} aria-label={label} className={cx('ib', className)}>
      <Icon name={icon} size={20} />
    </RACButton>
  )
}

export type IconLinkButtonProperties = Omit<
  LinkProps,
  'aria-label' | 'children' | 'className' | 'style'
> &
  IconLook

export function IconLinkButton({
  className,
  icon,
  label,
  ...rest
}: IconLinkButtonProperties) {
  return (
    <RACLink {...rest} aria-label={label} className={cx('ib', className)}>
      <Icon name={icon} size={20} />
    </RACLink>
  )
}
