import { useEffect, useState } from 'react'
import { BundleProvider, useBundle } from './builder/BundleContext'
import type { Catalog } from './catalog/catalog'
import { loadCatalog } from './catalog/loadCatalog'

type LoadState =
  { status: 'loading' | 'error' } | { status: 'ready'; catalog: Catalog }

function CatalogReady() {
  const { catalog } = useBundle()
  return <p role="status">{catalog.products.length} products available.</p>
}

export default function App() {
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    loadCatalog().then(
      (catalog) => {
        if (!cancelled) setLoadState({ status: 'ready', catalog })
      },
      () => {
        if (!cancelled) setLoadState({ status: 'error' })
      },
    )
    return () => {
      cancelled = true
    }
  }, [attempt])

  return (
    <main>
      <h1>EcomExperts Bundle Builder</h1>
      {loadState.status === 'loading' && <p role="status">Loading products…</p>}
      {loadState.status === 'ready' && (
        <BundleProvider catalog={loadState.catalog}>
          <CatalogReady />
        </BundleProvider>
      )}
      {loadState.status === 'error' && (
        <div role="alert">
          <p>Products could not be loaded.</p>
          <button
            type="button"
            onClick={() => {
              setLoadState({ status: 'loading' })
              setAttempt((current) => current + 1)
            }}
          >
            Retry
          </button>
        </div>
      )}
    </main>
  )
}
