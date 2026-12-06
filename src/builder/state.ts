import { DEFAULT_QUANTITY_LIMIT, STEPS } from '../catalog/catalog'
import type { Catalog, Product, Step, Variant } from '../catalog/catalog'

export interface BundleState {
  quantitiesByVariantId: Record<string, number>
  activeVariantByProductId: Record<string, string>
  openStep: Step | null
}

export type BundleAction =
  | { type: 'set-quantity'; variantId: string; quantity: number }
  | { type: 'change-quantity'; variantId: string; delta: number }
  | { type: 'select-variant'; productId: string; variantId: string }
  | { type: 'toggle-step'; step: Step }
  | { type: 'advance-step'; step: Step }

export function getQuantityLimit(product: Product, variant: Variant): number {
  return product.billingCadence === 'monthly'
    ? 1
    : (variant.quantityLimit ?? DEFAULT_QUANTITY_LIMIT)
}

export function isRequiredVariant(
  catalog: Catalog,
  variantId: string,
): boolean {
  return catalog.products.some(
    (product) => product.requiresVariantId === variantId,
  )
}

function findVariant(
  catalog: Catalog,
  variantId: string,
): { product: Product; variant: Variant } | undefined {
  for (const product of catalog.products) {
    const variant = product.variants.find(
      (candidate) => candidate.id === variantId,
    )
    if (variant) return { product, variant }
  }
  return undefined
}

function applyRequiredVariants(
  catalog: Catalog,
  quantities: Record<string, number>,
): Record<string, number> {
  const updated = { ...quantities }
  const requiredIds = new Set(
    catalog.products.flatMap((product) =>
      product.requiresVariantId ? [product.requiresVariantId] : [],
    ),
  )

  for (const id of requiredIds) {
    const isRequired = catalog.products.some(
      (product) =>
        product.requiresVariantId === id &&
        product.variants.some((variant) => (updated[variant.id] ?? 0) > 0),
    )
    if (isRequired) updated[id] = 1
    else delete updated[id]
  }
  return updated
}

export function createInitialBundleState(catalog: Catalog): BundleState {
  return {
    quantitiesByVariantId: applyRequiredVariants(
      catalog,
      catalog.initialQuantities,
    ),
    activeVariantByProductId: Object.fromEntries(
      catalog.products.map((product) => [product.id, product.defaultVariantId]),
    ),
    openStep: 'cameras',
  }
}

export function bundleReducer(
  catalog: Catalog,
  state: BundleState,
  action: BundleAction,
): BundleState {
  switch (action.type) {
    case 'select-variant': {
      const product = catalog.products.find(
        (item) => item.id === action.productId,
      )
      if (!product?.variants.some((variant) => variant.id === action.variantId))
        return state
      return {
        ...state,
        activeVariantByProductId: {
          ...state.activeVariantByProductId,
          [action.productId]: action.variantId,
        },
      }
    }
    case 'toggle-step':
      return {
        ...state,
        openStep: state.openStep === action.step ? null : action.step,
      }
    case 'advance-step': {
      const next = STEPS[STEPS.indexOf(action.step) + 1]
      return next ? { ...state, openStep: next } : state
    }
    case 'set-quantity':
    case 'change-quantity': {
      const selected = findVariant(catalog, action.variantId)
      const value =
        action.type === 'set-quantity' ? action.quantity : action.delta
      if (
        !selected ||
        !Number.isSafeInteger(value) ||
        isRequiredVariant(catalog, action.variantId)
      )
        return state

      const { product, variant } = selected
      const current = state.quantitiesByVariantId[variant.id] ?? 0
      const requested = action.type === 'set-quantity' ? value : current + value
      const limit = getQuantityLimit(product, variant)
      const quantity = Math.min(limit, Math.max(0, requested))
      const quantities = { ...state.quantitiesByVariantId }

      if (product.billingCadence === 'monthly' && quantity > 0) {
        for (const monthlyProduct of catalog.products.filter(
          (item) => item.billingCadence === 'monthly',
        )) {
          for (const monthlyVariant of monthlyProduct.variants)
            delete quantities[monthlyVariant.id]
        }
      }
      if (quantity > 0) quantities[variant.id] = quantity
      else delete quantities[variant.id]

      return {
        ...state,
        quantitiesByVariantId: applyRequiredVariants(catalog, quantities),
      }
    }
  }
}
