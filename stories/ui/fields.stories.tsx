import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { Button, IconLinkButton } from '@/components/ui/button'
import {
  ComboBoxField,
  SelectField,
  TextAreaField,
  TextField,
} from '@/components/ui/fields'
import { FormResponse } from '@/lib/zod/form-response'
import { bothThemes } from './both-themes'

const meta = {
  decorators: [bothThemes],
  title: 'UI/Fields',
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const reasons = [
  { id: 'lost', label: 'Perdido' },
  { id: 'damaged', label: 'Deteriorado' },
  { id: 'donated', label: 'Donado o retirado' },
  { id: 'other', label: 'Otro' },
]
const books = [
  { description: 'Eric Evans', id: 'b1', label: 'Domain-Driven Design' },
  { description: 'Steven Levy', id: 'b2', label: 'Hackers' },
  { description: 'Mariano Anaya', id: 'b3', label: 'Código limpio en Python' },
]
const state = FormResponse.custom(['field'], 'Este campo no es válido.', {})

export const Text: Story = {
  render: () => (
    <div className="flex w-80 flex-col gap-4">
      <TextField defaultValue="Hackers" label="Título" name="title" />
      <TextField
        hint="Separados por comas"
        label="Autores"
        name="authors"
        placeholder="Steven Levy"
      />
      <TextField
        action={
          <Button size="sm" variant="alt">
            Buscar datos
          </Button>
        }
        defaultValue="978-0-13-235088-4"
        label="ISBN"
        name="isbn"
      />
      <TextField
        hideLabel
        label="Título de la reseña"
        name="review"
        placeholder="Sin etiqueta a la vista"
      />
      <TextField
        defaultValue="No se puede cambiar"
        isDisabled
        label="Desactivado"
        name="disabled"
      />
      <TextField
        defaultValue="abc"
        hint="Con guiones o sin ellos"
        label="Con error"
        name="field"
        state={state}
      />
    </div>
  ),
}

export const LongText: Story = {
  render: () => (
    <div className="flex w-80 flex-col gap-4">
      <TextAreaField label="Nota" name="note" placeholder="Opcional" rows={2} />
      <TextAreaField isDisabled label="Desactivada" name="disabled" rows={2} />
      <TextAreaField label="Con error" name="field" state={state} />
    </div>
  ),
}

export const Select: Story = {
  render: () => (
    <div className="flex w-80 flex-col gap-4">
      <SelectField
        defaultValue="lost"
        label="Motivo"
        name="reason"
        options={reasons}
      />
      <SelectField label="Sin elegir" name="empty" options={reasons} />
      <SelectField
        isDisabled
        label="Desactivado"
        name="disabled"
        options={reasons}
      />
      <SelectField
        label="Con error"
        name="field"
        options={reasons}
        state={state}
      />
    </div>
  ),
}

export const ComboBox: Story = {
  render: () => (
    <div className="flex w-80 flex-col gap-4">
      <ComboBoxField
        action={
          <IconLinkButton
            href="#"
            icon="scan"
            label="Escanear código de barras"
          />
        }
        hint="Solo libros disponibles"
        label="Libro"
        name="book"
        options={books}
      />
      <ComboBoxField
        isDisabled
        label="Desactivado"
        name="disabled"
        options={books}
      />
      <ComboBoxField
        label="Con error"
        name="field"
        options={books}
        state={state}
      />
    </div>
  ),
}
