import { useEffect, useState } from 'react'
import { BuilderScreen } from './builder/BuilderScreen'
import { BundleProvider } from './builder/BundleContext'
import type { Catalog } from './catalog/catalog'
import { loadCatalog } from './catalog/loadCatalog'

type LoadState =
  { status: 'loading' | 'error' } | { status: 'ready'; catalog: Catalog }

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

  if (loadState.status === 'ready') {
    return (
      <BundleProvider catalog={loadState.catalog}>
        <BuilderScreen />
      </BundleProvider>
    )
  }

  return (
    <main className="catalog-status">
      <h1>EcomExperts Bundle Builder</h1>
      {loadState.status === 'loading' && <p role="status">Loading products…</p>}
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
