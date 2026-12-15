import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useActionState } from 'react'

import { TextField } from '@/components/ui/fields'
import { Form, SubmitButton } from '@/components/ui/form'
import { FormResponse } from '@/lib/zod/form-response'
import { bothThemes } from './both-themes'

const meta = {
  component: Form,
  decorators: [bothThemes],
  title: 'UI/Form',
} satisfies Meta<typeof Form>

export default meta
type Story = StoryObj<typeof meta>

const wait = (time: number) =>
  new Promise((resolve) => setTimeout(resolve, time))

async function save(_: FormResponse<unknown>, data: FormData) {
  await wait(1500)
  return data.get('title')
    ? FormResponse.success<unknown>({}, 'Guardado')
    : FormResponse.custom<unknown>(['title'], 'El título es obligatorio.', {})
}

function Example() {
  const [state, action] = useActionState(
    save,
    FormResponse.initialState<unknown>({}),
  )

  return (
    <Form action={action} className="flex w-80 flex-col gap-4">
      <TextField label="Título" name="title" state={state} />
      <TextField label="Autores" name="authors" state={state} />
      <SubmitButton>Guardar</SubmitButton>
      {state.success && <p>{state.message}</p>}
    </Form>
  )
}

/** Send it empty to see an error, and the button while it waits. */
export const WithResponse: Story = {
  args: { action: () => {}, children: null },
  render: () => <Example />,
}
