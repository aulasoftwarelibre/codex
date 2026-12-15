import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { CameraPicker, CameraView } from '@/components/ui/camera'
import { bothThemes } from './both-themes'

const meta = {
  args: { live: true },
  component: CameraView,
  decorators: [
    bothThemes,
    (Story) => (
      <div className="flex max-w-160 flex-col gap-4">
        <Story />
      </div>
    ),
  ],
  title: 'UI/Camera',
} satisfies Meta<typeof CameraView>

export default meta
type Story = StoryObj<typeof meta>

export const Live: Story = {}

/** "Cambiar cámara" only shows on phones: narrow the viewport. */
export const WithSeveralCameras: Story = {
  args: { onSwitch: () => {} },
  render: (args) => (
    <>
      <CameraView {...args} />
      <CameraPicker
        cameras={[
          { id: 'built-in', label: 'Cámara integrada' },
          { id: 'usb', label: 'Cámara USB' },
        ]}
        onChange={() => {}}
        selected="built-in"
      />
    </>
  ),
}

export const Searching: Story = { args: { searching: '9780132350884' } }

/** Smaller on phones while a result is shown. */
export const WithResult: Story = { args: { result: true } }

export const WithoutCamera: Story = {
  args: {
    error: 'No se pudo acceder a la cámara. Escribe el ISBN.',
    live: false,
  },
}
