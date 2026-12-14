import { Link } from '@heroui/react'
import { Navbar } from '@/app/components/navbar'

import { ThemeImage } from '@/components/image/theme-image'

export function Footer() {
  return (
    <Navbar className="h-24" position="static">
      <Navbar.Content justify="start">
        <Navbar.Item>
          <p className="text-muted">
            Desarrollado por el{' '}
            <Link
              href="https://uco.es/aulasoftwarelibre"
              target="_blank"
              rel="noopener noreferrer"
            >
              Aula de Software Libre
            </Link>
            .
          </p>
        </Navbar.Item>
      </Navbar.Content>

      <Navbar.Content justify="end">
        <Navbar.Item>
          <ThemeImage
            alt="Logos"
            height={50}
            srcDark="/images/logos-pie-white.png"
            srcLight="/images/logos-pie.png"
            width={150}
          />
        </Navbar.Item>
      </Navbar.Content>
    </Navbar>
  )
}
