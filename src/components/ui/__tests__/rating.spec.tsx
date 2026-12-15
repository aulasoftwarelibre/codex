import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { Rating, Stars } from '@/components/ui/rating'

afterEach(cleanup)

describe('Rating', () => {
  it('shows the average with a decimal comma and the number of reviews', () => {
    render(<Rating average={4.5} reviews={12} />)

    const rating = screen.getByRole('img', { name: '4,5 de 5, 12 reseñas' })
    expect(rating.textContent).toBe('4,5(12)')
  })

  it('rounds the average to one decimal', () => {
    render(<Rating average={3.96} reviews={1} />)

    expect(screen.getByRole('img', { name: '4,0 de 5, 1 reseña' })).toBeTruthy()
  })

  it('shows a dash without reviews', () => {
    render(<Rating average={0} reviews={0} />)

    const rating = screen.getByRole('img', { name: 'Sin reseñas' })
    expect(rating.textContent).toBe('—(0)')
  })

  it('leads from the large rating to the reviews', () => {
    render(
      <Rating average={4.5} reviews={12} reviewsHref="#resenas" size="lg" />,
    )

    expect(screen.getByText('4,5')).toBeTruthy()
    expect(
      screen.getByRole('link', { name: '12 reseñas' }).getAttribute('href'),
    ).toBe('#resenas')
  })

  it('draws the stars, the average and the count in the medium rating', () => {
    render(<Rating average={4.3} reviews={6} size="md" />)

    const rating = screen.getByRole('img', { name: '4,3 de 5, 6 reseñas' })
    expect(rating.textContent).toBe('4,3(6)')
    expect(rating.querySelectorAll('svg')).toHaveLength(5)
  })

  it('shows a dash in the medium rating without reviews', () => {
    render(<Rating average={0} reviews={0} size="md" />)

    expect(screen.getByRole('img', { name: 'Sin reseñas' }).textContent).toBe(
      '—(0)',
    )
  })
})

describe('Stars', () => {
  it('says the score it draws', () => {
    render(<Stars value={4} />)

    expect(screen.getByRole('img', { name: '4 de 5' })).toBeTruthy()
  })
})
