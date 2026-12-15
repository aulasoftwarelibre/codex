import '@/app/globals.css'

import { withThemeByClassName } from '@storybook/addon-themes'
import type { Preview } from '@storybook/nextjs-vite'

import { I18nProvider } from 'react-aria-components'

import { fontVariables } from '@/app/fonts'

document.documentElement.classList.add(...fontVariables.split(' '))

const preview: Preview = {
  decorators: [
    (Story) => (
      <I18nProvider locale="es-ES">
        <Story />
      </I18nProvider>
    ),
    withThemeByClassName({
      themes: {
        light: 'light',
        dark: 'dark',
      },
      defaultTheme: 'light',
    }),
  ],
  parameters: {
    actions: { argTypesRegex: '^on[A-Z].*' },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
}

export default preview
