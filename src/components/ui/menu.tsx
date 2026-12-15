'use client'

import { type ReactNode, useId } from 'react'
import {
  Header,
  MenuTrigger,
  Popover,
  Menu as RACMenu,
  MenuItem as RACMenuItem,
  MenuSection as RACMenuSection,
  Separator,
} from 'react-aria-components'

import { Icon, type IconName } from '@/components/ui/icon'
import { SwitchMark } from '@/components/ui/switch'
import { cx } from '@/lib/utils/cx'

interface MenuProperties {
  children: ReactNode
  /** Over the items, only to read. */
  header?: ReactNode
  label: string
  /** The button that opens it. */
  trigger: ReactNode
}

export function Menu({ children, header, label, trigger }: MenuProperties) {
  const headerId = useId()

  return (
    <MenuTrigger>
      {trigger}
      <Popover
        className="menu-pop"
        containerPadding={12}
        offset={10}
        placement="bottom end"
      >
        {header && (
          <>
            <div className="menu-h" id={headerId}>
              {header}
            </div>
            <hr className="menu-hr" />
          </>
        )}
        <RACMenu
          aria-describedby={header ? headerId : undefined}
          aria-label={label}
          className="menu-in"
        >
          {children}
        </RACMenu>
      </Popover>
    </MenuTrigger>
  )
}

interface MenuItemProperties {
  children: string
  count?: number
  href?: string
  icon?: IconName
  onAction?: () => void
  /** `primary`: the item is drawn as the main button. */
  variant?: 'danger' | 'primary'
}

export function MenuItem({
  children,
  count,
  icon,
  variant,
  ...rest
}: MenuItemProperties) {
  return (
    <RACMenuItem
      {...rest}
      className={variant === 'primary' ? 'btn menu-btn' : cx('mi', variant)}
      textValue={children}
    >
      {icon && <Icon name={icon} />}
      {children}
      {count !== undefined && <small> {count}</small>}
    </RACMenuItem>
  )
}

interface MenuSectionProperties {
  children: ReactNode
  label: string
}

export function MenuSection({ children, label }: MenuSectionProperties) {
  return (
    <RACMenuSection>
      <Header className="menu-l">{label}</Header>
      {children}
    </RACMenuSection>
  )
}

interface MenuSwitchProperties {
  children: string
  icon?: IconName
  isSelected: boolean
  onChange: (isSelected: boolean) => void
}

/** Turns something on and off without closing the menu. */
export function MenuSwitch({
  children,
  icon,
  isSelected,
  onChange,
}: MenuSwitchProperties) {
  return (
    <RACMenuSection
      aria-label={children}
      onSelectionChange={() => onChange(!isSelected)}
      selectedKeys={isSelected ? [children] : []}
      selectionMode="multiple"
      shouldCloseOnSelect={false}
    >
      <RACMenuItem className="mi" id={children} textValue={children}>
        {icon && <Icon name={icon} />}
        {children}
        <SwitchMark className="ml-auto" />
      </RACMenuItem>
    </RACMenuSection>
  )
}

export function MenuDivider() {
  return <Separator className="menu-hr" />
}
