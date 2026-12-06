import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import database from '../data/db.json'
import App from './App'
import { validateCatalog } from './catalog/catalog'
import { loadCatalog } from './catalog/loadCatalog'

vi.mock('./catalog/loadCatalog', () => ({
  loadCatalog: vi.fn(),
}))

beforeEach(() => {
  vi.mocked(loadCatalog).mockReset()
  vi.mocked(loadCatalog).mockResolvedValue(validateCatalog(database.catalog))
})

describe('App', () => {
  it('renders the builder and review after loading the catalog', async () => {
    render(<App />)

    expect(
      await screen.findByRole('complementary', {
        name: 'Your security system',
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('main')).toContainElement(
      screen.getByRole('heading', {
        level: 1,
        name: 'Let’s get started!',
      }),
    )
  })

  it('offers a retry when the catalog cannot be loaded', async () => {
    vi.mocked(loadCatalog).mockRejectedValueOnce(new Error('API unavailable'))
    render(<App />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Products could not be loaded.',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(
      await screen.findByRole('complementary', {
        name: 'Your security system',
      }),
    ).toBeInTheDocument()
  })
})
