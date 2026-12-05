import { createContext, useContext, useReducer } from 'react'
import type { Dispatch, ReactNode } from 'react'
import type { Catalog } from '../catalog/catalog'
import { bundleReducer, createInitialBundleState } from './state'
import type { BundleAction, BundleState } from './state'

interface BundleContextValue {
  catalog: Catalog
  state: BundleState
  dispatch: Dispatch<BundleAction>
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
    createInitialBundleState,
  )
  return (
    <BundleContext.Provider value={{ catalog, state, dispatch }}>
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
