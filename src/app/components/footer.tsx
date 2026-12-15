'use client'

import { useState } from 'react'

import { ThemeImage } from '@/components/image/theme-image'
import { Button, TextButton } from '@/components/ui/button'
import { Dialog, DialogActions } from '@/components/ui/dialog'

function Credits() {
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

/** On phones the credits go in «Acerca de», to leave room above the bottom bar. */
export function Footer() {
  const [isOpen, setOpen] = useState(false)
  const close = () => setOpen(false)

  return (
    <footer className="ft">
      <div className="ft-in">
        <div className="ft-credits">
          <Credits />
        </div>
        <div className="ft-about">
          <TextButton onPress={() => setOpen(true)}>Acerca de</TextButton>
        </div>
      </div>
      <Dialog isOpen={isOpen} onClose={close} title="Acerca de Codex">
        <Credits />
        <DialogActions>
          <Button onPress={close} variant="alt">
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>
    </footer>
  )
}
