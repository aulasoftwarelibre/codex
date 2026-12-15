import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { FileField } from '@/components/ui/file-field'

afterEach(cleanup)

const photo = new File(['photo'], 'photo.jpg', { type: 'image/jpeg' })

describe('FileField', () => {
  it('sends the chosen file under its name and tells who listens', () => {
    const onChange = vi.fn()
    render(
      <form aria-label="Libro">
        <FileField
          buttonLabel="Cambiar"
          label="Portada"
          name="cover"
          onChange={onChange}
        />
      </form>,
    )
    const input = screen.getByLabelText<HTMLInputElement>('Portada')

    const transfer = new DataTransfer()
    transfer.items.add(photo)
    input.files = transfer.files
    fireEvent.change(input)

    const form = screen.getByRole('form', { name: 'Libro' })
    const sent = new FormData(form as HTMLFormElement).get('cover') as File
    expect(sent.name).toBe('photo.jpg')
    expect(onChange).toHaveBeenCalledWith(photo)
  })

  it('opens the file picker from its button', async () => {
    render(<FileField buttonLabel="Cambiar" label="Portada" name="cover" />)
    const input = screen.getByLabelText<HTMLInputElement>('Portada')
    const click = vi.spyOn(input, 'click')

    await userEvent.click(screen.getByRole('button', { name: 'Cambiar' }))

    expect(click).toHaveBeenCalledOnce()
  })

  it('shows its hint and its error', () => {
    render(
      <FileField
        buttonLabel="Cambiar"
        error="La portada es demasiado grande."
        hint="JPEG, PNG o WebP"
        label="Portada"
        name="cover"
      />,
    )

    expect(screen.getByText('JPEG, PNG o WebP')).toBeTruthy()
    expect(screen.getByRole('alert').textContent).toBe(
      'La portada es demasiado grande.',
    )
    expect(screen.getByLabelText('Portada').getAttribute('aria-invalid')).toBe(
      'true',
    )
  })
})
