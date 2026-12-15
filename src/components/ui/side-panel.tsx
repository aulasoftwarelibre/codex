'use client'

import { type ReactNode, useEffect, useId, useRef } from 'react'
import { FocusScope } from 'react-aria/FocusScope'
import { useModalOverlay } from 'react-aria/useModalOverlay'
import { useOverlay } from 'react-aria/useOverlay'

import { IconButton } from '@/components/ui/button'
import { Heading, Muted } from '@/components/ui/text'
import { useMediaQuery } from '@/lib/hooks/use-media-query'

interface PanelLayoutProperties {
  children: ReactNode
  /** The `SidePanel`. */
  panel: ReactNode
}

/** A list with the panel that edits it at its side. */
export function PanelLayout({ children, panel }: PanelLayoutProperties) {
  return (
    <div className="split">
      <div className="split-main">{children}</div>
      {panel}
    </div>
  )
}

interface PanelProperties {
  /** Usually a `Form` that ends with `PanelActions`. */
  children: ReactNode
  hint?: string
  /** At the left of the title. */
  media?: ReactNode
  onClose: () => void
  title: string
}

/** A column on computers. On tablets and phones it covers the page, as a dialog. */
export function SidePanel({
  isOpen,
  ...rest
}: PanelProperties & { isOpen: boolean }) {
  return isOpen ? <OpenPanel {...rest} /> : null
}

const unused = {
  open: () => {},
  point: null,
  setOpen: () => {},
  setPoint: () => {},
  toggle: () => {},
}

// One tree for every width: going from one to another must not lose the typed data
function OpenPanel({ children, hint, media, onClose, title }: PanelProperties) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const covers = useMediaQuery('(max-width: 900px)')

  const { modalProps } = useModalOverlay(
    { isDismissable: true },
    { ...unused, close: onClose, isOpen: covers },
    ref,
  )
  const { overlayProps } = useOverlay(
    {
      isOpen: !covers,
      onClose,
      shouldCloseOnInteractOutside: () => false,
    },
    ref,
  )
  const props = {
    ...(covers ? modalProps : overlayProps),
    'aria-labelledby': titleId,
    'aria-modal': covers || undefined,
    role: covers ? 'dialog' : 'region',
  }

  useEffect(() => ref.current?.focus(), [])

  return (
    <FocusScope contain={covers} restoreFocus>
      <div className="pn">
        <div {...props} className="box pn-f" ref={ref} tabIndex={-1}>
          <IconButton
            className="pn-x"
            icon="close"
            label="Cerrar"
            onPress={onClose}
          />
          <header className="pn-h">
            {media}
            <div>
              <Heading as="h2" id={titleId}>
                {title}
              </Heading>
              {hint && <Muted size="hint">{hint}</Muted>}
            </div>
          </header>
          {children}
        </div>
      </div>
    </FocusScope>
  )
}

/** The buttons of the panel: on phones they stay at the bottom of the screen. */
export function PanelActions({ children }: { children: ReactNode }) {
  return <div className="pn-act">{children}</div>
}
