import { Fraunces, Geist } from 'next/font/google'

const fraunces = Fraunces({
  axes: ['opsz'],
  style: ['normal', 'italic'],
  subsets: ['latin', 'latin-ext'],
  variable: '--font-fraunces',
})

const geist = Geist({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-geist',
})

export const fontVariables = `${fraunces.variable} ${geist.variable}`
