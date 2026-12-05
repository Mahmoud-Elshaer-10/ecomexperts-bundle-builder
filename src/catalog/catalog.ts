export const DEFAULT_QUANTITY_LIMIT = 99
export const STEPS = ['cameras', 'plan', 'sensors', 'protection'] as const
export const REVIEW_GROUPS = [
  'Cameras',
  'Sensors',
  'Accessories',
  'Plan',
] as const

export type Step = (typeof STEPS)[number]
export type ReviewGroup = (typeof REVIEW_GROUPS)[number]
export type BillingCadence = 'one-time' | 'monthly'

export interface Variant {
  id: string
  label: string
  imagePath: string
  thumbnailPath?: string
  priceCents: number
  compareAtCents?: number
  quantityLimit?: number
}

export interface Product {
  id: string
  name: string
  step: Step
  reviewGroup: ReviewGroup
  billingCadence: BillingCadence
  defaultVariantId: string
  description?: string
  badge?: string
  learnMoreUrl?: string
  requiresVariantId?: string
  variants: Variant[]
}

export interface Catalog {
  schemaVersion: 1
  currency: 'USD'
  products: Product[]
  initialQuantities: Record<string, number>
  shipping: { priceCents: number; compareAtCents?: number }
}

type ObjectValue = Record<string, unknown>

const MAX_PRICE_CENTS = 100_000_000
const MAX_PRODUCTS = 1000

function object(value: unknown, field: string): ObjectValue {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`Invalid catalog: ${field} must be an object`)
  }
  return value as ObjectValue
}

function string(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`Invalid catalog: ${field} must be a nonempty string`)
  }
  return value
}

function id(value: unknown, field: string): string {
  const result = string(value, field)
  if (result === 'prototype' || Object.hasOwn(Object.prototype, result)) {
    throw new Error(`Invalid catalog: ${field} is reserved`)
  }
  return result
}

function optionalString(value: unknown, field: string): string | undefined {
  return value === undefined ? undefined : string(value, field)
}

function assetPath(value: unknown, field: string): string {
  const path = string(value, field)
  if (
    !/^assets\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.(?:png|svg|jpe?g|webp|gif)$/.test(
      path,
    )
  ) {
    throw new Error(`Invalid catalog: ${field} must be a local asset path`)
  }
  return path
}

function learnMoreUrl(value: unknown): string | undefined {
  if (value === undefined) return undefined
  const link = string(value, 'product.learnMoreUrl')
  try {
    const url = new URL(link)
    if (url.protocol === 'https:' && !url.username && !url.password) return link
  } catch {
    // Malformed and unsupported links are both catalog errors.
  }
  throw new Error('Invalid catalog: product.learnMoreUrl must be an HTTPS link')
}

function integer(value: unknown, field: string, maximum: number): number {
  if (
    !Number.isSafeInteger(value) ||
    (value as number) < 0 ||
    (value as number) > maximum
  ) {
    throw new Error(
      `Invalid catalog: ${field} must be an integer from 0 to ${maximum}`,
    )
  }
  return value as number
}

function price(value: unknown, field: string): number {
  return integer(value, field, MAX_PRICE_CENTS)
}

function optionalPrice(value: unknown, field: string): number | undefined {
  return value === undefined ? undefined : price(value, field)
}

function choice<T extends string>(
  value: unknown,
  options: readonly T[],
  field: string,
): T {
  if (typeof value !== 'string' || !options.includes(value as T)) {
    throw new Error(`Invalid catalog: ${field} has an unsupported value`)
  }
  return value as T
}

function variant(value: unknown): Variant {
  const item = object(value, 'variant')
  const quantityLimit =
    item.quantityLimit === undefined
      ? undefined
      : integer(item.quantityLimit, 'quantityLimit', DEFAULT_QUANTITY_LIMIT)
  if (quantityLimit === 0)
    throw new Error('Invalid catalog: quantityLimit must be positive')
  return {
    id: id(item.id, 'variant.id'),
    label: string(item.label, 'variant.label'),
    imagePath: assetPath(item.imagePath, 'variant.imagePath'),
    thumbnailPath:
      item.thumbnailPath === undefined
        ? undefined
        : assetPath(item.thumbnailPath, 'variant.thumbnailPath'),
    priceCents: price(item.priceCents, 'variant.priceCents'),
    compareAtCents: optionalPrice(
      item.compareAtCents,
      'variant.compareAtCents',
    ),
    quantityLimit,
  }
}

function product(value: unknown): Product {
  const item = object(value, 'product')
  if (
    !Array.isArray(item.variants) ||
    item.variants.length === 0 ||
    item.variants.length > DEFAULT_QUANTITY_LIMIT
  ) {
    throw new Error('Invalid catalog: product must have 1 to 99 variants')
  }
  return {
    id: id(item.id, 'product.id'),
    name: string(item.name, 'product.name'),
    step: choice(item.step, STEPS, 'product.step'),
    reviewGroup: choice(item.reviewGroup, REVIEW_GROUPS, 'product.reviewGroup'),
    billingCadence: choice(
      item.billingCadence,
      ['one-time', 'monthly'],
      'product.billingCadence',
    ),
    defaultVariantId: string(item.defaultVariantId, 'product.defaultVariantId'),
    description: optionalString(item.description, 'product.description'),
    badge: optionalString(item.badge, 'product.badge'),
    learnMoreUrl: learnMoreUrl(item.learnMoreUrl),
    requiresVariantId: optionalString(
      item.requiresVariantId,
      'product.requiresVariantId',
    ),
    variants: item.variants.map(variant),
  }
}

export function validateCatalog(value: unknown): Catalog {
  const source = object(value, 'catalog')
  if (source.schemaVersion !== 1 || source.currency !== 'USD') {
    throw new Error('Invalid catalog: unsupported schema or currency')
  }
  if (
    !Array.isArray(source.products) ||
    source.products.length === 0 ||
    source.products.length > MAX_PRODUCTS
  ) {
    throw new Error('Invalid catalog: products must be a nonempty array')
  }
  const products = source.products.map(product)
  const productIds = new Set<string>()
  const variants = new Map<string, { variant: Variant; product: Product }>()
  for (const item of products) {
    if (productIds.has(item.id))
      throw new Error('Invalid catalog: duplicate product ID')
    productIds.add(item.id)
    if (!item.variants.some((entry) => entry.id === item.defaultVariantId)) {
      throw new Error(
        'Invalid catalog: default variant does not belong to product',
      )
    }
    for (const entry of item.variants) {
      if (variants.has(entry.id))
        throw new Error('Invalid catalog: duplicate variant ID')
      variants.set(entry.id, { variant: entry, product: item })
      if (
        entry.compareAtCents !== undefined &&
        entry.compareAtCents < entry.priceCents
      ) {
        throw new Error('Invalid catalog: compare-at price is below price')
      }
    }
  }
  const requiredVariantIds = new Set<string>()
  for (const item of products) {
    if (!item.requiresVariantId) continue
    const required = variants.get(item.requiresVariantId)
    if (
      !required ||
      required.product.id === item.id ||
      required.product.billingCadence !== 'one-time' ||
      required.variant.priceCents !== 0 ||
      required.variant.quantityLimit !== 1 ||
      required.product.requiresVariantId
    ) {
      throw new Error('Invalid catalog: invalid required variant')
    }
    requiredVariantIds.add(item.requiresVariantId)
  }
  const quantities = object(source.initialQuantities, 'initialQuantities')
  const initialQuantities: Record<string, number> = Object.create(null)
  for (const [id, value] of Object.entries(quantities)) {
    const entry = variants.get(id)
    if (!entry)
      throw new Error(
        'Invalid catalog: initial quantity references unknown variant',
      )
    initialQuantities[id] = integer(
      value,
      `initial quantity for ${id}`,
      entry.variant.quantityLimit ?? DEFAULT_QUANTITY_LIMIT,
    )
  }
  let monthlyTotal = 0
  const requiredInInitialSelection = new Set<string>()
  for (const item of products) {
    const total = item.variants.reduce(
      (sum, entry) => sum + (initialQuantities[entry.id] ?? 0),
      0,
    )
    if (item.billingCadence === 'monthly') monthlyTotal += total
    if (total > 0 && item.requiresVariantId)
      requiredInInitialSelection.add(item.requiresVariantId)
  }
  if (monthlyTotal > 1)
    throw new Error(
      'Invalid catalog: monthly subscription quantity exceeds one',
    )
  for (const id of requiredVariantIds) {
    const expected = requiredInInitialSelection.has(id) ? 1 : 0
    if ((initialQuantities[id] ?? 0) !== expected) {
      throw new Error(
        'Invalid catalog: initial selection has an invalid required variant quantity',
      )
    }
  }
  const shippingValue = object(source.shipping, 'shipping')
  const shipping = {
    priceCents: price(shippingValue.priceCents, 'shipping.priceCents'),
    compareAtCents: optionalPrice(
      shippingValue.compareAtCents,
      'shipping.compareAtCents',
    ),
  }
  if (
    shipping.compareAtCents !== undefined &&
    shipping.compareAtCents < shipping.priceCents
  ) {
    throw new Error('Invalid catalog: shipping compare-at price is below price')
  }
  return {
    schemaVersion: 1,
    currency: 'USD',
    products,
    initialQuantities,
    shipping,
  }
}
