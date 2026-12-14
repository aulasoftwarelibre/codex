import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { Button } from '@/components/ui/button'
import { Notices, notifyError, notifySuccess } from '@/components/ui/notices'

const meta = {
  component: Notices,
  title: 'UI/Notices',
} satisfies Meta<typeof Notices>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {
  render: () => (
    <>
      <Notices />
      <div className="flex gap-3">
        <Button onPress={() => notifySuccess('Perfil actualizado')}>
          Éxito
        </Button>
        <Button
          onPress={() =>
            notifyError(
              'No se ha podido guardar el cambio porque el título del libro es demasiado largo para mostrarse en una sola línea.',
            )
          }
          variant="danger"
        >
          Error
        </Button>
      </div>
    </>
  ),
}
