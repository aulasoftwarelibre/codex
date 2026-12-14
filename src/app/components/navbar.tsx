import type { ReactNode } from 'react'

interface NavbarProperties {
  children: ReactNode
  className?: string
  position?: 'static' | 'sticky' | 'fixed'
}

export function Navbar({
  children,
  position = 'static',
  className = '',
}: NavbarProperties) {
  const positionClass =
    position === 'sticky'
      ? 'sticky top-0'
      : position === 'fixed'
        ? 'fixed top-0'
        : 'relative'

  return (
    <nav
      className={`z-40 flex w-full items-center px-6 bg-background/70 backdrop-blur-lg border-b border-separator ${positionClass} ${className}`}
    >
      <header className="flex h-16 w-full items-center justify-between mx-auto max-w-7xl">
        {children}
      </header>
    </nav>
  )
}

interface NavbarBrandProperties {
  children: ReactNode
  className?: string
}

Navbar.Brand = function NavbarBrand({
  children,
  className = '',
}: NavbarBrandProperties) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>{children}</div>
  )
}

interface NavbarContentProperties {
  children: ReactNode
  className?: string
  justify?: 'start' | 'center' | 'end'
}

Navbar.Content = function NavbarContent({
  children,
  justify = 'start',
  className = '',
}: NavbarContentProperties) {
  const justifyClass =
    justify === 'end'
      ? 'justify-end'
      : justify === 'center'
        ? 'justify-center'
        : 'justify-start'

  return (
    <ul className={`flex items-center gap-4 ${justifyClass} ${className}`}>
      {children}
    </ul>
  )
}

interface NavbarItemProperties {
  children: ReactNode
  className?: string
}

Navbar.Item = function NavbarItem({
  children,
  className = '',
}: NavbarItemProperties) {
  return <li className={className}>{children}</li>
}
