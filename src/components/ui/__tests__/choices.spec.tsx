import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { Form, SubmitButton } from '@/components/ui/form'
import { ScoreInput } from '@/components/ui/score-input'
import { SearchField } from '@/components/ui/search-field'
import {
  FilterList,
  SegmentedFilter,
  SegmentedLinks,
  SegmentedRadioGroup,
} from '@/components/ui/segmented'
import { Switch } from '@/components/ui/switch'
import { FormResponse } from '@/lib/zod/form-response'

afterEach(cleanup)

const status = [
  { count: 512, id: 'all', label: 'Todos' },
  { count: 477, id: 'available', label: 'Disponibles' },
  { count: 31, id: 'loaned', label: 'Prestados' },
]

async function sent(action: ReturnType<typeof vi.fn>, name: string) {
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
  return action.mock.lastCall?.[0].get(name)
}

interface FilterScreenProperties {
  Filter: typeof SegmentedFilter
  onChange: (value: string) => void
}

function FilterScreen({ Filter, onChange }: FilterScreenProperties) {
  const [value, setValue] = useState('all')

  return (
    <Filter
      label="Estado"
      onChange={(id) => {
        onChange(id)
        setValue(id)
      }}
      options={status}
      value={value}
    />
  )
}

describe('Switch', () => {
  it('is turned on with the keyboard and sent with the form', async () => {
    const user = userEvent.setup()
    const action = vi.fn()
    render(
      <Form action={action}>
        <Switch
          hint="Puede pedir libros prestados"
          label="Socio"
          name="member"
        />
        <SubmitButton>Guardar</SubmitButton>
      </Form>,
    )
    const control = screen.getByRole<HTMLInputElement>('switch', {
      name: 'Socio',
    })
    expect(await sent(action, 'member')).toBeNull()

    control.focus()
    await user.keyboard(' ')

    expect(control.checked).toBe(true)
    expect(await sent(action, 'member')).toBe('on')
  })

  it('says whose it is when it is on a list', () => {
    render(<Switch label="Socio" of="Noelia Vargas" variant="bare" />)

    expect(
      screen.getByRole('switch', { name: 'Socio: Noelia Vargas' }),
    ).toBeTruthy()
  })

  it('shows the error of the response', () => {
    render(
      <Switch
        label="Administrador"
        name="admin"
        state={FormResponse.custom(['admin'], 'Es el último.', {})}
      />,
    )

    expect(screen.getByRole('alert').textContent).toBe('Es el último.')
  })
})

describe('SegmentedLinks', () => {
  it('marks the current page', () => {
    render(
      <SegmentedLinks
        current="/admin/users"
        items={[
          { href: '/admin/books', label: 'Libros' },
          { href: '/admin/users', label: 'Usuarios' },
        ]}
        label="Secciones de gestión"
      />,
    )
    const nav = within(
      screen.getByRole('navigation', { name: 'Secciones de gestión' }),
    )

    expect(
      nav.getByRole('link', { name: 'Usuarios' }).getAttribute('aria-current'),
    ).toBe('page')
    expect(
      nav.getByRole('link', { name: 'Libros' }).hasAttribute('aria-current'),
    ).toBe(false)
  })
})

describe.each([
  ['SegmentedFilter', SegmentedFilter, '{ArrowRight}'],
  ['FilterList', FilterList, '{ArrowDown}'],
])('%s', (_, Filter, arrow) => {
  it('changes with the keyboard, shows the counts and keeps one chosen', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(<FilterScreen Filter={Filter} onChange={onChange} />)
    const group = within(screen.getByRole('radiogroup', { name: 'Estado' }))
    const option = (name: string) =>
      group.getByRole<HTMLElement>('radio', { name })
    expect(option('Todos 512').getAttribute('aria-checked')).toBe('true')

    await user.tab()
    await user.keyboard(`${arrow}{Enter}`)
    expect(onChange).toHaveBeenLastCalledWith('available')
    expect(option('Disponibles 477').getAttribute('aria-checked')).toBe('true')

    await user.keyboard('{Enter}')
    expect(onChange).toHaveBeenCalledOnce()
    expect(option('Disponibles 477').getAttribute('aria-checked')).toBe('true')
  })
})

describe('SegmentedRadioGroup', () => {
  it('is chosen with the arrows and sent with the form', async () => {
    const user = userEvent.setup()
    const action = vi.fn()
    render(
      <Form action={action}>
        <SegmentedRadioGroup
          defaultValue="system"
          label="Tema"
          name="theme"
          options={[
            { id: 'system', label: 'Sistema' },
            { id: 'dark', label: 'Oscuro' },
          ]}
        />
        <SubmitButton>Guardar</SubmitButton>
      </Form>,
    )
    expect(screen.getByRole('radiogroup', { name: 'Tema' })).toBeTruthy()

    await user.tab()
    await user.keyboard('{ArrowRight}')

    expect(
      screen.getByRole<HTMLInputElement>('radio', { name: 'Oscuro' }).checked,
    ).toBe(true)
    expect(await sent(action, 'theme')).toBe('dark')
  })
})

describe('ScoreInput', () => {
  it('is chosen with the arrows and sent with the form', async () => {
    const user = userEvent.setup()
    const action = vi.fn()
    const onChange = vi.fn()
    render(
      <Form action={action}>
        <ScoreInput
          defaultValue={3}
          label="Valoración"
          name="score"
          onChange={onChange}
        />
        <SubmitButton>Guardar</SubmitButton>
      </Form>,
    )
    const group = within(screen.getByRole('radiogroup', { name: 'Valoración' }))
    expect(group.getAllByRole('radio')).toHaveLength(5)

    await user.tab()
    await user.keyboard('{ArrowRight}')

    expect(
      group.getByRole<HTMLInputElement>('radio', { name: '4 de 5' }).checked,
    ).toBe(true)
    expect(onChange).toHaveBeenLastCalledWith(4)
    expect(await sent(action, 'score')).toBe('4')
  })

  it('shows the error of the response', () => {
    render(
      <ScoreInput
        label="Valoración"
        name="score"
        state={FormResponse.custom(['score'], 'Elige de 1 a 5.', {})}
      />,
    )

    expect(screen.getByRole('alert').textContent).toBe('Elige de 1 a 5.')
  })
})

describe('SearchField', () => {
  it('searches with Enter and empties with Escape', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(
      <SearchField
        label="Buscar en el catálogo"
        onSubmit={onSubmit}
        placeholder="Busca por título, autor o ISBN"
      />,
    )
    const box = screen.getByRole<HTMLInputElement>('searchbox', {
      name: 'Buscar en el catálogo',
    })

    await user.type(box, 'perl{Enter}')
    expect(onSubmit).toHaveBeenCalledWith('perl')

    await user.keyboard('{Escape}')
    expect(box.value).toBe('')
  })
})
