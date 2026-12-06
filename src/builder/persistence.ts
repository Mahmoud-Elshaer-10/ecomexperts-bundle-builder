import { STEPS } from '../catalog/catalog'
import type { Catalog } from '../catalog/catalog'
import {
  bundleReducer,
  createInitialBundleState,
  isRequiredVariant,
} from './state'
import type { BundleState } from './state'

export const BUNDLE_STORAGE_KEY = 'ecomexperts-bundle-builder:bundle'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function loadSavedBundle(catalog: Catalog): BundleState {
  const initial = createInitialBundleState(catalog)
  try {
    const stored = window.localStorage.getItem(BUNDLE_STORAGE_KEY)
    if (stored === null) return initial

    const saved: unknown = JSON.parse(stored)
    if (
      !isRecord(saved) ||
      saved.version !== 1 ||
      !isRecord(saved.quantitiesByVariantId) ||
      !isRecord(saved.activeVariantByProductId) ||
      !Object.hasOwn(saved, 'openStep')
    ) {
      return initial
    }

    let state: BundleState = { ...initial, quantitiesByVariantId: {} }
    let hasMonthlySelection = false
    for (const product of catalog.products) {
      for (const variant of product.variants) {
        if (!Object.hasOwn(saved.quantitiesByVariantId, variant.id)) continue
        const quantity = saved.quantitiesByVariantId[variant.id]
        if (
          typeof quantity !== 'number' ||
          !Number.isSafeInteger(quantity) ||
          isRequiredVariant(catalog, variant.id) ||
          (product.billingCadence === 'monthly' && hasMonthlySelection)
        ) {
          continue
        }
        state = bundleReducer(catalog, state, {
          type: 'set-quantity',
          variantId: variant.id,
          quantity,
        })
        if (product.billingCadence === 'monthly' && quantity > 0) {
          hasMonthlySelection = true
        }
      }
      if (Object.hasOwn(saved.activeVariantByProductId, product.id)) {
        const variantId = saved.activeVariantByProductId[product.id]
        if (typeof variantId === 'string') {
          state = bundleReducer(catalog, state, {
            type: 'select-variant',
            productId: product.id,
            variantId,
          })
        }
      }
    }
    const openStep =
      saved.openStep === null
        ? null
        : (STEPS.find((step) => step === saved.openStep) ?? initial.openStep)
    return { ...state, openStep }
  } catch {
    return initial
  }
}

export function saveBundle(catalog: Catalog, state: BundleState): boolean {
  try {
    const quantitiesByVariantId = Object.fromEntries(
      Object.entries(state.quantitiesByVariantId).filter(
        ([variantId]) => !isRequiredVariant(catalog, variantId),
      ),
    )
    window.localStorage.setItem(
      BUNDLE_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        quantitiesByVariantId,
        activeVariantByProductId: state.activeVariantByProductId,
        openStep: state.openStep,
      }),
    )
    return true
  } catch {
    return false
  }
}
