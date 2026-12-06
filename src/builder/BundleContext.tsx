import { createContext, useContext, useReducer } from 'react'
import type { Dispatch, ReactNode } from 'react'
import type { Catalog } from '../catalog/catalog'
import { loadSavedBundle, saveBundle } from './persistence'
import { bundleReducer } from './state'
import type { BundleAction, BundleState } from './state'

interface BundleContextValue {
  catalog: Catalog
  state: BundleState
  dispatch: Dispatch<BundleAction>
  save: () => boolean
}

const BundleContext = createContext<BundleContextValue | null>(null)

export function BundleProvider({
  catalog,
  children,
}: {
  catalog: Catalog
  children: ReactNode
}) {
  const [state, dispatch] = useReducer(
    (current: BundleState, action: BundleAction) =>
      bundleReducer(catalog, current, action),
    catalog,
    loadSavedBundle,
  )
  return (
    <BundleContext.Provider
      value={{
        catalog,
        state,
        dispatch,
        save: () => saveBundle(catalog, state),
      }}
    >
      {children}
    </BundleContext.Provider>
  )
}

export function useBundle(): BundleContextValue {
  const context = useContext(BundleContext)
  if (!context)
    throw new Error('useBundle must be used within a BundleProvider')
  return context
}
