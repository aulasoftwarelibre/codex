import type { IconName } from '@/components/ui/icon'

interface Section {
  href: string
  icon: IconName
  label: string
  pages: RegExp
}

const catalog: Section = {
  href: '/books',
  icon: 'books',
  label: 'Catálogo',
  pages: /^\/(search|books(?!\/new$|\/[^/]+\/edit$))(\/|$)/,
}

const myLoans: Section = {
  href: '/settings/profile#mis-prestamos',
  icon: 'my-loans',
  label: 'Mis préstamos',
  pages: /^\/settings(\/|$)/,
}

const management: Section = {
  href: '/admin/books',
  icon: 'loans',
  label: 'Gestión',
  pages: /^\/(admin(\/|$)|books\/new$|books\/[^/]+\/edit$)/,
}

export const sections = { catalog, management, myLoans }

/** Where each one is managed today: their screens are still to come. */
export const managementLinks = {
  books: '/admin/books',
  loans: '/books',
  users: '/admin/users',
}

export const currentPage = ({ pages }: Section, pathname: string) =>
  pages.test(pathname) ? 'page' : undefined
