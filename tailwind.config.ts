import { heroui } from '@heroui/theme'
import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './node_modules/@heroui/theme/dist/components/(avatar|breadcrumbs|button|card|divider|dropdown|input|kbd|link|listbox|modal|navbar|progress|radio|toggle|table|tabs|user|ripple|spinner|menu|popover|checkbox|spacer).js',
  ],
  darkMode: 'class',
  plugins: [heroui()],
}

// eslint-disable-next-line import/no-default-export
export default config
