import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { type ReactNode, useState } from 'react'

import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/dialog'
import { SelectField, TextAreaField, TextField } from '@/components/ui/fields'
import { NoticeBox } from '@/components/ui/notice-box'
import { Who } from '@/components/ui/who'

const meta = { title: 'UI/Dialog' } satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

interface ExampleProperties {
  children: ReactNode
  confirmLabel: string
  isConfirmDisabled?: boolean
  title: string
}

function Example(properties: ExampleProperties) {
  const [isOpen, setOpen] = useState(false)

  return (
    <div className="bg-bg p-4">
      <Button onPress={() => setOpen(true)} variant="bad">
        {properties.confirmLabel}
      </Button>
      <ConfirmDialog
        {...properties}
        action={async () => {
          await new Promise((resolve) => setTimeout(resolve, 1500))
          setOpen(false)
        }}
        isOpen={isOpen}
        onClose={() => setOpen(false)}
      />
    </div>
  )
}

/** It opens outside the story: change the theme in the toolbar. */
export const WithFields: Story = {
  render: () => (
    <Example confirmLabel="Dar de baja" title="¿Dar de baja «Clean Code»?">
      <p>
        Dejará de verse en el catálogo. Se conservan su histórico de préstamos y
        sus reseñas, y podrás restaurarlo desde Gestión, en «De baja».
      </p>
      <SelectField
        defaultValue="lost"
        label="Motivo"
        name="reason"
        options={[
          { id: 'lost', label: 'Perdido' },
          { id: 'damaged', label: 'Deteriorado' },
          { id: 'donated', label: 'Donado o retirado' },
          { id: 'other', label: 'Otro' },
        ]}
      />
      <TextAreaField label="Nota" name="note" placeholder="Opcional" rows={2} />
    </Example>
  ),
}

export const WithNotice: Story = {
  render: () => (
    <Example
      confirmLabel="Devolver y dar de baja"
      title="Este libro está prestado"
    >
      <p>
        Para dar de baja «Free Software, Free Society» antes hay que registrar
        su devolución.
      </p>
      <div className="rounded-12 border border-line px-3.5 py-3">
        <Who
          details={['Desde el 3 de noviembre de 2026, hace 41 días']}
          media={<Avatar name="Lucía Romero" size="s" />}
          title="Lucía Romero"
        />
      </div>
      <NoticeBox>
        Si se ha perdido, devuélvelo y dalo de baja con el motivo «Perdido». El
        préstamo queda en el histórico.
      </NoticeBox>
    </Example>
  ),
}

export const ConfirmDisabled: Story = {
  render: () => (
    <Example
      confirmLabel="Eliminar usuario"
      isConfirmDisabled
      title="¿Eliminar a Noelia Vargas?"
    >
      <p>
        Se borra su cuenta y no podrá iniciar sesión. Sus reseñas se eliminan y
        su histórico de préstamos se conserva sin nombre.
      </p>
      <TextField
        label="Escribe su correo para confirmar"
        name="email"
        placeholder="noelia.vargas@example.org"
      />
    </Example>
  ),
}
