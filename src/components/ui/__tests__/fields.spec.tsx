import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useActionState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { IconButton } from '@/components/ui/button'
import {
  ComboBoxField,
  SelectField,
  TextAreaField,
  TextField,
} from '@/components/ui/fields'
import { Form, SubmitButton } from '@/components/ui/form'
import { FormResponse } from '@/lib/zod/form-response'

afterEach(cleanup)

const description = (element: HTMLElement) =>
  (element.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent)
    .join(' ')

const reasons = [
  { id: 'lost', label: 'Perdido' },
  { id: 'other', label: 'Otro' },
]
const members = [
  { id: 'u1', label: 'Íñigo Serrano' },
  { id: 'u2', label: 'Lucía Romero' },
]

function ReviewForm({ save }: { save: () => Promise<void> }) {
  const [state, action] = useActionState(
    async (_: FormResponse<unknown>, data: FormData) => {
      await save()
      return data.get('title') === 'bien'
        ? FormResponse.success({}, 'Guardado')
        : FormResponse.custom(['title'], 'Falta el título.', {})
    },
    FormResponse.initialState<unknown>({}),
  )

  return (
    <Form action={action}>
      <TextField isRequired label="Título" name="title" state={state} />
      <TextAreaField label="Nota" name="note" state={state} />
      <SubmitButton>Guardar</SubmitButton>
      {state.success && <p>{state.message}</p>}
    </Form>
  )
}

describe('Field errors', () => {
  type State = { state: FormResponse<unknown> }
  const campo = { label: 'Campo', name: 'field' }
  const fields = [
    ['TextField', (props: State) => <TextField {...campo} {...props} />],
    [
      'TextAreaField',
      (props: State) => <TextAreaField {...campo} {...props} />,
    ],
    [
      'SelectField',
      (props: State) => <SelectField {...campo} {...props} options={reasons} />,
    ],
    [
      'ComboBoxField',
      (props: State) => (
        <ComboBoxField {...campo} {...props} options={members} />
      ),
    ],
  ] as const

  it.each(fields)('%s shows the error of its own name', (_, Field) => {
    const response = FormResponse.custom(['field'], 'No es válido.', {})
    render(<Field state={response} />)

    const control = screen.getByLabelText(/Campo/)
    expect(screen.getByRole('alert').textContent).toBe('No es válido.')
    expect(description(control)).toContain('No es válido.')
  })

  it.each(fields)('%s ignores the errors of other fields', (_, Field) => {
    const response = FormResponse.custom(['other'], 'No es válido.', {})
    render(<Field state={response} />)

    expect(screen.queryByRole('alert')).toBeNull()
    expect(
      screen.getByLabelText(/Campo/).getAttribute('aria-invalid'),
    ).toBeNull()
  })
})

describe('TextField', () => {
  it('is described by its hint', () => {
    render(
      <TextField hint="Separados por comas" label="Autores" name="authors" />,
    )

    expect(description(screen.getByLabelText('Autores'))).toBe(
      'Separados por comas',
    )
  })
})

describe('SelectField', () => {
  it('is chosen with the keyboard and sent with the form', async () => {
    const user = userEvent.setup()
    const action = vi.fn()
    render(
      <Form action={action}>
        <SelectField
          defaultValue="lost"
          label="Motivo"
          name="reason"
          options={reasons}
        />
        <SubmitButton>Guardar</SubmitButton>
      </Form>,
    )

    await user.tab()
    await user.keyboard('o')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(action.mock.calls[0]?.[0].get('reason')).toBe('other')
  })
})

describe('ComboBoxField', () => {
  it('finds without accents, with the keyboard, and sends the id', async () => {
    const user = userEvent.setup()
    const action = vi.fn()
    render(
      <Form action={action}>
        <ComboBoxField label="Socio" name="member" options={members} />
        <SubmitButton>Guardar</SubmitButton>
      </Form>,
    )

    await user.tab()
    await user.keyboard('inigo')
    expect(
      screen.getAllByRole('option').map((option) => option.textContent),
    ).toEqual(['Íñigo Serrano'])
    await user.keyboard('{ArrowDown}{Enter}')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(action.mock.calls[0]?.[0].get('member')).toBe('u1')
  })

  it('says when nothing matches', async () => {
    const user = userEvent.setup()
    render(<ComboBoxField label="Socio" name="member" options={members} />)

    await user.tab()
    await user.keyboard('zzz')

    expect(screen.getByText('Sin resultados')).toBeTruthy()
  })

  it('leaves the search to whoever asks for it', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(
      <ComboBoxField
        label="Socio"
        name="member"
        onSearch={onSearch}
        options={members}
      />,
    )

    await user.tab()
    await user.keyboard('978')

    expect(onSearch).toHaveBeenLastCalledWith('978')
    expect(screen.getAllByRole('option')).toHaveLength(2)
  })

  it('does not take over the button next to it', async () => {
    const user = userEvent.setup()
    const onPress = vi.fn()
    render(
      <ComboBoxField
        action={<IconButton icon="scan" label="Escanear" onPress={onPress} />}
        label="Libro"
        name="book"
        options={members}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Escanear' }))

    expect(onPress).toHaveBeenCalledOnce()
    expect(screen.queryByRole('listbox')).toBeNull()
  })
})

describe('Form', () => {
  it('keeps what was typed after an error, and can be sent again', async () => {
    const user = userEvent.setup()
    render(<ReviewForm save={async () => {}} />)
    const note = screen.getByLabelText<HTMLTextAreaElement>('Nota')

    await user.type(note, 'Una nota larga')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Falta el título.',
    )
    expect(note.value).toBe('Una nota larga')

    await user.type(screen.getByLabelText('Título'), 'bien')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('Guardado')).toBeTruthy()
  })

  it('is pending while it saves, and is sent only once', async () => {
    const user = userEvent.setup()
    let finish = () => {}
    const save = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve
        }),
    )
    render(<ReviewForm save={save} />)

    await user.type(screen.getByLabelText('Título'), 'bien{Enter}')
    expect(await screen.findByRole('progressbar')).toBeTruthy()
    const button = screen.getByRole('button', { name: /Guardar/ })
    await user.click(button)
    await user.type(screen.getByLabelText('Título'), '{Enter}')
    expect(save).toHaveBeenCalledOnce()

    finish()

    expect(await screen.findByText('Guardado')).toBeTruthy()
    expect(screen.queryByRole('progressbar')).toBeNull()
  })
})
