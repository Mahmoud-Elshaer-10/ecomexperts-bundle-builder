import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadCatalog } from './loadCatalog'

afterEach(() => vi.unstubAllGlobals())

describe('development catalog loading', () => {
  it('surfaces an API failure without silently using the bundled catalog', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 503 })
    vi.stubGlobal('fetch', fetchMock)
    await expect(loadCatalog()).rejects.toThrow('Catalog request failed (503)')
    expect(fetchMock).toHaveBeenCalledWith('/api/catalog')
  })

  it('rejects malformed catalog data from the API', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) }),
    )
    await expect(loadCatalog()).rejects.toThrow('Invalid catalog')
  })
})
