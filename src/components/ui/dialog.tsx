'use client'

import type { ReactNode } from 'react'
import {
  Heading,
  Modal,
  ModalOverlay,
  Dialog as RACDialog,
} from 'react-aria-components'

import { Button } from '@/components/ui/button'
import { Form, SubmitButton } from '@/components/ui/form'

interface DialogProperties {
  children: ReactNode
  isOpen: boolean
  /** When it is closed without choosing anything. */
  onClose: () => void
  title: string
}

export function Dialog({
  role = 'dialog',
  ...properties
}: DialogProperties & { role?: 'alertdialog' | 'dialog' }) {
  const { children, isOpen, onClose, title } = properties

  return (
    <ModalOverlay
      className="veil"
      isDismissable={role === 'dialog'}
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <Modal className="box dlg">
        <RACDialog className="dlg-in" role={role}>
          <Heading className="h2" slot="title">
            {title}
          </Heading>
          {children}
        </RACDialog>
      </Modal>
    </ModalOverlay>
  )
}

export function DialogActions({ children }: { children: ReactNode }) {
  return <div className="dlg-act">{children}</div>
}

interface ConfirmDialogProperties extends Omit<DialogProperties, 'children'> {
  /** Gets the fields among the children. It does not close the dialog. */
  action: (data: FormData) => void | Promise<void>
  cancelLabel?: string
  /** What will happen, and the fields it needs. */
  children?: ReactNode
  confirmLabel: string
  isConfirmDisabled?: boolean
  pendingLabel?: string
  variant?: 'danger' | 'primary'
}

export function ConfirmDialog({
  action,
  cancelLabel = 'Cancelar',
  children,
  confirmLabel,
  isConfirmDisabled,
  onClose,
  pendingLabel,
  variant = 'danger',
  ...rest
}: ConfirmDialogProperties) {
  return (
    <Dialog {...rest} onClose={onClose} role="alertdialog">
      <Form action={action} className="dlg-in">
        {children}
        <DialogActions>
          <Button onPress={onClose} variant="alt">
            {cancelLabel}
          </Button>
          <SubmitButton
            isDisabled={isConfirmDisabled}
            pendingLabel={pendingLabel}
            variant={variant}
          >
            {confirmLabel}
          </SubmitButton>
        </DialogActions>
      </Form>
    </Dialog>
  )
}
