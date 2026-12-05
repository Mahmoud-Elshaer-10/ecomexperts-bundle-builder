import type {
  Catalog,
  Product,
  ReviewGroup,
  Step,
  Variant,
} from '../catalog/catalog'
import type { BundleState } from './state'

export interface ReviewLine {
  product: Product
  variant: Variant
  quantity: number
  totalCents: number
  compareAtCents: number
  isRequired: boolean
}

export interface PriceSummary {
  totalCents: number
  compareAtCents: number
  savingsCents: number
}

export function selectStepCount(
  catalog: Catalog,
  state: BundleState,
  step: Step,
): number {
  return catalog.products.filter(
    (product) =>
      product.step === step &&
      product.variants.some(
        (variant) => (state.quantitiesByVariantId[variant.id] ?? 0) > 0,
      ),
  ).length
}

export function selectReviewGroups(
  catalog: Catalog,
  state: BundleState,
): Record<ReviewGroup, ReviewLine[]> {
  const groups: Record<ReviewGroup, ReviewLine[]> = {
    Cameras: [],
    Sensors: [],
    Accessories: [],
    Plan: [],
  }
  const requiredIds = new Set(
    catalog.products.flatMap((product) =>
      product.requiresVariantId ? [product.requiresVariantId] : [],
    ),
  )

  for (const product of catalog.products) {
    for (const variant of product.variants) {
      const quantity = state.quantitiesByVariantId[variant.id] ?? 0
      if (quantity <= 0) continue
      groups[product.reviewGroup].push({
        product,
        variant,
        quantity,
        totalCents: quantity * variant.priceCents,
        compareAtCents:
          quantity * (variant.compareAtCents ?? variant.priceCents),
        isRequired: requiredIds.has(variant.id),
      })
    }
  }
  return groups
}

export function selectPrices(
  catalog: Catalog,
  state: BundleState,
): {
  oneTime: PriceSummary
  monthly: PriceSummary
  shipping: PriceSummary | null
} {
  let oneTimeTotal = 0
  let oneTimeCompareAt = 0
  let monthlyTotal = 0
  let monthlyCompareAt = 0
  let hasPhysicalProducts = false

  for (const lines of Object.values(selectReviewGroups(catalog, state))) {
    for (const line of lines) {
      if (line.product.billingCadence === 'monthly') {
        monthlyTotal += line.totalCents
        monthlyCompareAt += line.compareAtCents
      } else {
        hasPhysicalProducts = true
        oneTimeTotal += line.totalCents
        oneTimeCompareAt += line.compareAtCents
      }
    }
  }

  const shipping = hasPhysicalProducts
    ? {
        totalCents: catalog.shipping.priceCents,
        compareAtCents:
          catalog.shipping.compareAtCents ?? catalog.shipping.priceCents,
        savingsCents:
          (catalog.shipping.compareAtCents ?? catalog.shipping.priceCents) -
          catalog.shipping.priceCents,
      }
    : null
  if (shipping) {
    oneTimeTotal += shipping.totalCents
    oneTimeCompareAt += shipping.compareAtCents
  }
  return {
    oneTime: {
      totalCents: oneTimeTotal,
      compareAtCents: oneTimeCompareAt,
      savingsCents: oneTimeCompareAt - oneTimeTotal,
    },
    monthly: {
      totalCents: monthlyTotal,
      compareAtCents: monthlyCompareAt,
      savingsCents: monthlyCompareAt - monthlyTotal,
    },
    shipping,
  }
}
