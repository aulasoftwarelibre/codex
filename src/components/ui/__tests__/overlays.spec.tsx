import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Window } from 'happy-dom'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AvatarButton } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { ConfirmDialog, Dialog } from '@/components/ui/dialog'
import { ComboBoxField, TextField } from '@/components/ui/fields'
import { Form, SubmitButton } from '@/components/ui/form'
import {
  Menu,
  MenuDivider,
  MenuItem,
  MenuSection,
  MenuSwitch,
} from '@/components/ui/menu'
import { Notices, notifyError } from '@/components/ui/notices'
import { PanelActions, SidePanel } from '@/components/ui/side-panel'

const { happyDOM } = window as unknown as Pick<Window, 'happyDOM'>
const setWidth = (width: number) =>
  act(() => happyDOM.setViewport({ height: 900, width }))

beforeEach(() => setWidth(1440))
afterEach(cleanup)

const focused = () => document.activeElement
const button = (name: string) => screen.getByRole('button', { name })

interface UserMenuProperties {
  onDark?: (isDark: boolean) => void
  onSignOut?: () => void
}

function UserMenu({ onDark = () => {}, onSignOut }: UserMenuProperties) {
  const [isDark, setDark] = useState(false)

  return (
    <Menu
      header={<p>marta@example.org</p>}
      label="Menú de usuario"
      trigger={<AvatarButton label="Menú de usuario" name="Marta Cabello" />}
    >
      <MenuItem count={2} href="/profile" icon="my-loans">
        Mis préstamos
      </MenuItem>
      <MenuDivider />
      <MenuSection label="Administración">
        <MenuItem href="/admin/books">Libros</MenuItem>
      </MenuSection>
      <MenuSwitch
        icon="moon"
        isSelected={isDark}
        onChange={(value) => {
          setDark(value)
          onDark(value)
        }}
      >
        Tema oscuro
      </MenuSwitch>
      <MenuItem icon="sign-out" onAction={onSignOut} variant="danger">
        Cerrar sesión
      </MenuItem>
    </Menu>
  )
}

describe('Menu', () => {
  it('opens, moves and acts with the keyboard, and returns the focus', async () => {
    const user = userEvent.setup()
    const onSignOut = vi.fn()
    render(<UserMenu onSignOut={onSignOut} />)

    await user.tab()
    await user.keyboard('{Enter}')
    const menu = screen.getByRole('menu', { name: 'Menú de usuario' })
    // happy-dom leaves the focus around the menu; browsers, on its first item
    within(menu).getAllByRole('menuitem')[0]?.focus()
    await user.keyboard('{End}{Enter}')

    expect(onSignOut).toHaveBeenCalledOnce()
    expect(screen.queryByRole('menu')).toBeNull()
    await waitFor(() => expect(focused()).toBe(button('Menú de usuario')))
  })

  it('closes with Escape', async () => {
    const user = userEvent.setup()
    render(<UserMenu />)
    await user.click(button('Menú de usuario'))
    expect(screen.getByRole('menu')).toBeTruthy()

    await user.keyboard('{Escape}')

    expect(screen.queryByRole('menu')).toBeNull()
    await waitFor(() => expect(focused()).toBe(button('Menú de usuario')))
  })

  it('announces its header, its sections and the counts', async () => {
    render(<UserMenu />)
    await userEvent.click(button('Menú de usuario'))

    const menu = screen.getByRole('menu')
    const described = document.getElementById(
      menu.getAttribute('aria-describedby') ?? '',
    )
    expect(described?.textContent).toBe('marta@example.org')
    const section = within(
      screen.getByRole('group', { name: 'Administración' }),
    )
    expect(
      section.getByRole('menuitem', { name: 'Libros' }).getAttribute('href'),
    ).toBe('/admin/books')
    expect(
      screen.getByRole('menuitem', { name: 'Mis préstamos 2' }),
    ).toBeTruthy()
  })

  it('has a switch that does not close it', async () => {
    const onDark = vi.fn()
    render(<UserMenu onDark={onDark} />)
    await userEvent.click(button('Menú de usuario'))
    const item = screen.getByRole('menuitemcheckbox', { name: 'Tema oscuro' })
    expect(item.getAttribute('aria-checked')).toBe('false')

    await userEvent.click(item)

    expect(onDark).toHaveBeenCalledWith(true)
    expect(
      screen
        .getByRole('menuitemcheckbox', { name: 'Tema oscuro' })
        .getAttribute('aria-checked'),
    ).toBe('true')
  })
})

interface WithdrawProperties {
  action?: (data: FormData) => void | Promise<void>
}

function Withdraw({ action = () => {} }: WithdrawProperties) {
  const [isOpen, setOpen] = useState(false)

  return (
    <>
      <Button onPress={() => setOpen(true)}>Abrir</Button>
      <ConfirmDialog
        action={action}
        confirmLabel="Dar de baja"
        isOpen={isOpen}
        onClose={() => setOpen(false)}
        title="¿Dar de baja «Hackers»?"
      >
        <TextField label="Nota" name="note" />
      </ConfirmDialog>
    </>
  )
}

describe('ConfirmDialog', () => {
  it('is announced, keeps the focus, closes with Escape and returns it', async () => {
    const user = userEvent.setup()
    render(<Withdraw />)
    await user.click(button('Abrir'))

    const dialog = screen.getByRole('alertdialog', {
      name: '¿Dar de baja «Hackers»?',
    })
    for (let step = 0; step < 5; step++) {
      await user.tab()
      expect(dialog.contains(focused())).toBe(true)
    }
    expect(button('Abrir').closest('[inert]')).toBeTruthy()

    await user.keyboard('{Escape}')

    expect(screen.queryByRole('alertdialog')).toBeNull()
    await waitFor(() => expect(focused()).toBe(button('Abrir')))
  })

  it('sends its fields when confirmed, and shows it is working', async () => {
    let finish = () => {}
    const action = vi.fn(
      (_: FormData) =>
        new Promise<void>((resolve) => {
          finish = resolve
        }),
    )
    render(<Withdraw action={action} />)
    await userEvent.click(button('Abrir'))

    await userEvent.type(screen.getByLabelText('Nota'), 'Perdido')
    await userEvent.click(button('Dar de baja'))

    expect(action.mock.calls[0]?.[0].get('note')).toBe('Perdido')
    expect(await screen.findByRole('progressbar')).toBeTruthy()
    await act(async () => finish())
  })

  it('does nothing when cancelled', async () => {
    const action = vi.fn()
    render(<Withdraw action={action} />)
    await userEvent.click(button('Abrir'))
    expect(screen.getByRole('alertdialog')).toBeTruthy()

    await userEvent.click(button('Cancelar'))

    expect(action).not.toHaveBeenCalled()
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })
})

describe('Dialog', () => {
  it('is announced by its title', () => {
    render(
      <Dialog isOpen onClose={() => {}} title="Elige un libro">
        Texto
      </Dialog>,
    )

    expect(screen.getByRole('dialog', { name: 'Elige un libro' })).toBeTruthy()
  })
})

interface PanelProperties {
  onSave?: (data: FormData) => void
  onWithdraw?: (data: FormData) => void
}

function Panel({ onSave = () => {}, onWithdraw = () => {} }: PanelProperties) {
  const [isOpen, setOpen] = useState(false)
  const [isAsking, setAsking] = useState(false)

  return (
    <>
      <Button onPress={() => setOpen(true)}>Editar</Button>
      <SidePanel
        isOpen={isOpen}
        onClose={() => setOpen(false)}
        title="Editar libro"
      >
        <Form action={onSave}>
          <TextField label="Título" name="title" />
          <ComboBoxField
            label="Socio"
            name="member"
            options={[{ id: 'u1', label: 'Lucía Romero' }]}
          />
          <Button onPress={() => setAsking(true)}>
            Dar de baja este libro
          </Button>
          <PanelActions>
            <SubmitButton>Guardar</SubmitButton>
          </PanelActions>
          <ConfirmDialog
            action={onWithdraw}
            confirmLabel="Dar de baja"
            isOpen={isAsking}
            onClose={() => setAsking(false)}
            title="¿Dar de baja?"
          />
        </Form>
      </SidePanel>
    </>
  )
}

describe('SidePanel', () => {
  it('is part of the page on a computer', async () => {
    const user = userEvent.setup()
    render(<Panel />)
    await user.click(button('Editar'))

    const panel = screen.getByRole('region', { name: 'Editar libro' })
    expect(panel.contains(focused())).toBe(true)
    expect(button('Editar').closest('[inert]')).toBeNull()

    await user.keyboard('{Escape}')

    expect(screen.queryByRole('region')).toBeNull()
    await waitFor(() => expect(focused()).toBe(button('Editar')))
  })

  it.each([900, 640])(
    'covers the page, keeps the focus and returns it at %i px',
    async (width) => {
      setWidth(width)
      const user = userEvent.setup()
      render(<Panel />)
      await user.click(button('Editar'))

      const panel = screen.getByRole('dialog', { name: 'Editar libro' })
      for (let step = 0; step < 7; step++) {
        await user.tab()
        expect(panel.contains(focused())).toBe(true)
      }
      expect(button('Editar').closest('[inert]')).toBeTruthy()

      await user.keyboard('{Escape}')

      expect(screen.queryByRole('dialog')).toBeNull()
      await waitFor(() => expect(focused()).toBe(button('Editar')))
    },
  )

  it('closes with its button', async () => {
    setWidth(640)
    render(<Panel />)
    await userEvent.click(button('Editar'))

    await userEvent.click(button('Cerrar'))

    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('keeps what was typed when the screen turns', async () => {
    render(<Panel />)
    await userEvent.click(button('Editar'))
    await userEvent.type(screen.getByLabelText('Título'), 'Hackers')

    setWidth(800)

    expect(screen.getByRole('dialog', { name: 'Editar libro' })).toBeTruthy()
    expect(screen.getByLabelText<HTMLInputElement>('Título').value).toBe(
      'Hackers',
    )
  })

  it.each([1440, 800])(
    'stays open when Escape closes something inside it at %i px',
    async (width) => {
      setWidth(width)
      const user = userEvent.setup()
      render(<Panel />)
      await user.click(button('Editar'))

      await user.click(screen.getByRole('combobox'))
      expect(screen.getByRole('listbox')).toBeTruthy()
      await user.keyboard('{Escape}')
      expect(screen.queryByRole('listbox')).toBeNull()
      expect(screen.getByText('Editar libro')).toBeTruthy()

      await user.click(button('Dar de baja este libro'))
      expect(screen.getByRole('alertdialog')).toBeTruthy()
      await user.keyboard('{Escape}')
      expect(screen.queryByRole('alertdialog')).toBeNull()
      expect(screen.getByText('Editar libro')).toBeTruthy()
    },
  )

  it('does not send its form when a dialog inside it is confirmed', async () => {
    const onSave = vi.fn()
    const onWithdraw = vi.fn()
    render(<Panel onSave={onSave} onWithdraw={onWithdraw} />)
    await userEvent.click(button('Editar'))
    await userEvent.click(button('Dar de baja este libro'))

    await userEvent.click(button('Dar de baja'))

    expect(onWithdraw).toHaveBeenCalledOnce()
    expect(onSave).not.toHaveBeenCalled()
  })

  it('stays open when a notice over it is closed', async () => {
    setWidth(640)
    render(
      <>
        <Notices />
        <Panel />
      </>,
    )
    await userEvent.click(button('Editar'))
    act(() => notifyError('No se ha podido guardar'))
    const notice = screen.getByRole('alertdialog')
    expect(notice.closest('[inert]')).toBeNull()

    await userEvent.click(
      within(notice).getByRole('button', { name: 'Cerrar' }),
    )

    expect(screen.queryByText('No se ha podido guardar')).toBeNull()
    expect(screen.getByRole('dialog', { name: 'Editar libro' })).toBeTruthy()
  })
})
