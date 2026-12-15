import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Avatar } from '@/components/ui/avatar'
import { gravatar } from '@/lib/utils/gravatar'

const person = { email: 'marta@example.org', name: 'Marta Cabello' }
const picture = () => document.querySelector('img')

const alreadyLoaded = (complete: boolean) =>
  vi
    .spyOn(HTMLImageElement.prototype, 'complete', 'get')
    .mockReturnValue(complete)

beforeEach(() => {
  alreadyLoaded(false)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('Avatar', () => {
  it('shows the initials without a picture', () => {
    render(<Avatar {...person} />)

    expect(screen.getByText('MC')).toBeTruthy()
  })

  it('shows the picture instead of the initials', () => {
    render(<Avatar {...person} image="https://example.org/marta.png" />)

    expect(picture()?.src).toBe('https://example.org/marta.png')
    expect(screen.queryByText('MC')).toBeNull()
  })

  it('asks Gravatar for an error, not its generic picture', () => {
    render(<Avatar {...person} image={gravatar(person.email)} />)

    expect(new URL(picture()?.src ?? '').searchParams.get('d')).toBe('404')
  })

  it('falls back to the initials when the picture does not load', () => {
    render(<Avatar {...person} image={gravatar(person.email)} />)

    fireEvent.error(picture() as HTMLImageElement)

    expect(screen.getByText('MC')).toBeTruthy()
    expect(picture()).toBeNull()
  })

  it('falls back when the picture failed before the page was ready', () => {
    alreadyLoaded(true)

    render(<Avatar {...person} image={gravatar(person.email)} />)

    expect(screen.getByText('MC')).toBeTruthy()
  })

  it('tries again when the person changes', () => {
    const { rerender } = render(
      <Avatar {...person} image="https://example.org/broken.png" />,
    )
    fireEvent.error(picture() as HTMLImageElement)

    rerender(<Avatar {...person} image="https://example.org/marta.png" />)

    expect(picture()?.src).toBe('https://example.org/marta.png')
  })
})

describe('Avatar with an icon', () => {
  it('draws the icon instead of the initials', () => {
    const { container } = render(<Avatar {...person} icon="mail" />)

    expect(container.querySelector('svg')).toBeTruthy()
    expect(screen.queryByText('MC')).toBeNull()
  })
})
