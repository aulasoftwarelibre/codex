import { ThemeImage } from '@/components/image/theme-image'
import { Button } from '@/components/ui/button'
import { Dialog, DialogActions } from '@/components/ui/dialog'

export function Credits() {
  return (
    <>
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
    </>
  )
}

export function About({
  isOpen,
  onClose,
}: {
  isOpen: boolean
  onClose: () => void
}) {
  return (
    <Dialog isOpen={isOpen} onClose={onClose} title="Acerca de Codex">
      <Credits />
      <DialogActions>
        <Button onPress={onClose} variant="alt">
          Cerrar
        </Button>
      </DialogActions>
    </Dialog>
  )
}
