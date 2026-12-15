import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import {
  Button,
  LinkButton,
  ReloadLink,
  TextButton,
} from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { bothThemes } from './both-themes'

const meta = {
  component: Button,
  decorators: [bothThemes],
  title: 'UI/Button',
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

const variants = [
  ['primary', 'Pedir prestado'],
  ['alt', 'Devolver'],
  ['bad', 'Dar de baja'],
  ['danger', 'Eliminar usuario'],
] as const
const sizes = ['md', 'sm'] as const

export const Buttons: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {sizes.map((size) => (
        <div className="flex flex-wrap gap-3" key={size}>
          {variants.map(([variant, label]) => (
            <Button key={variant} size={size} variant={variant}>
              {label}
            </Button>
          ))}
        </div>
      ))}
    </div>
  ),
}

export const Links: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      {sizes.map((size) => (
        <div className="flex flex-wrap gap-3" key={size}>
          {variants.map(([variant, label]) => (
            <LinkButton href="#" key={variant} size={size} variant={variant}>
              {label}
            </LinkButton>
          ))}
        </div>
      ))}
    </div>
  ),
}

export const Disabled: Story = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      {variants.map(([variant, label]) => (
        <Button isDisabled key={variant} variant={variant}>
          {label}
        </Button>
      ))}
      <LinkButton href="#" isDisabled>
        Enlace
      </LinkButton>
    </div>
  ),
}

export const WithIcon: Story = {
  render: () => (
    <LinkButton href="#" variant="alt">
      <Icon name="scan" />
      Escanear
    </LinkButton>
  ),
}

export const FullWidth: Story = {
  render: () => (
    <div className="w-60">
      <Button fullWidth size="sm">
        Pedir prestado
      </Button>
    </div>
  ),
}

export const InSentence: Story = {
  render: () => (
    <p className="text-mut">
      Has devuelto 14 libros. <TextButton>Ver histórico</TextButton>
    </p>
  ),
}

/** On the page without a connection: it works before the scripts load. */
export const Reload: Story = {
  render: () => <ReloadLink>Reintentar</ReloadLink>,
}
