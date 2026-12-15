import { ThemeImage } from '@/components/image/theme-image'

export function Footer() {
  return (
    <footer className="ft">
      <div className="ft-in">
        <p>
          Desarrollado por el{' '}
          <a
            href="https://uco.es/aulasoftwarelibre"
            rel="noopener noreferrer"
            target="_blank"
          >
            Aula de Software Libre
          </a>
          .
        </p>
        <ThemeImage
          alt="Logos"
          height={52}
          srcDark="/images/logos-pie-white.png"
          srcLight="/images/logos-pie.png"
          width={150}
        />
      </div>
    </footer>
  )
}
