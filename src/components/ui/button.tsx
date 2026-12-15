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
  variant?: 'primary' | 'alt' | 'bad' | 'danger'
}

function look({ className, fullWidth, size, variant }: Look) {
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

export type TextButtonProperties = Omit<ButtonProps, 'className' | 'style'>

/** An action that reads as a link inside a sentence. */
export function TextButton(props: TextButtonProperties) {
  return <RACButton {...props} className="lnk" />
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

/** Loads the same address again. A plain link: it works without the page's scripts, as offline. */
export function ReloadLink({ children }: { children: string }) {
  return (
    // biome-ignore lint/a11y/useValidAnchor: an empty address is this same page
    <a className={look({ fullWidth: true })} href="">
      {children}
    </a>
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
