import { describe, expect, it } from 'vitest'
import data from '../../data/db.json'
import { validateCatalog } from '../catalog/catalog'
import type { Catalog } from '../catalog/catalog'
import { selectPrices, selectReviewGroups, selectStepCount } from './selectors'
import { bundleReducer, createInitialBundleState } from './state'
import type { BundleAction, BundleState } from './state'

const catalog: Catalog = {
  schemaVersion: 1,
  currency: 'USD',
  shipping: { priceCents: 0, compareAtCents: 599 },
  initialQuantities: { white: 1, sensor: 2, plan: 1 },
  products: [
    {
      id: 'camera',
      name: 'Camera',
      step: 'cameras',
      reviewGroup: 'Cameras',
      billingCadence: 'one-time',
      defaultVariantId: 'white',
      variants: [
        {
          id: 'white',
          label: 'White',
          imagePath: 'white.png',
          priceCents: 2798,
          compareAtCents: 3598,
          quantityLimit: 3,
        },
        {
          id: 'black',
          label: 'Black',
          imagePath: 'black.png',
          priceCents: 2798,
          compareAtCents: 3598,
        },
      ],
    },
    {
      id: 'sensor',
      name: 'Motion sensor',
      step: 'sensors',
      reviewGroup: 'Sensors',
      billingCadence: 'one-time',
      defaultVariantId: 'sensor',
      requiresVariantId: 'hub',
      variants: [
        {
          id: 'sensor',
          label: 'Default',
          imagePath: 'sensor.png',
          priceCents: 2999,
        },
      ],
    },
    {
      id: 'hub',
      name: 'Hub',
      step: 'sensors',
      reviewGroup: 'Sensors',
      billingCadence: 'one-time',
      defaultVariantId: 'hub',
      variants: [
        {
          id: 'hub',
          label: 'Default',
          imagePath: 'hub.png',
          priceCents: 0,
          compareAtCents: 2992,
          quantityLimit: 1,
        },
      ],
    },
    {
      id: 'accessory',
      name: 'Accessory',
      step: 'protection',
      reviewGroup: 'Accessories',
      billingCadence: 'one-time',
      defaultVariantId: 'accessory',
      variants: [
        {
          id: 'accessory',
          label: 'Default',
          imagePath: 'accessory.png',
          priceCents: 2098,
        },
      ],
    },
    {
      id: 'plan',
      name: 'Plan',
      step: 'plan',
      reviewGroup: 'Plan',
      billingCadence: 'monthly',
      defaultVariantId: 'plan',
      variants: [
        {
          id: 'plan',
          label: 'Standard',
          imagePath: 'plan.png',
          priceCents: 999,
          compareAtCents: 1299,
          quantityLimit: 1,
        },
        {
          id: 'other-plan',
          label: 'Other',
          imagePath: 'plan.png',
          priceCents: 1599,
          quantityLimit: 1,
        },
      ],
    },
  ],
}

const reduce = (state: BundleState, action: BundleAction) =>
  bundleReducer(catalog, state, action)

describe('bundle state', () => {
  it('derives the approved initial totals from the canonical catalog', () => {
    const canonical = validateCatalog(data.catalog)
    const prices = selectPrices(canonical, createInitialBundleState(canonical))
    expect(prices.oneTime).toEqual({
      totalCents: 19988,
      compareAtCents: 25379,
      savingsCents: 5391,
    })
    expect(prices.monthly).toEqual({
      totalCents: 999,
      compareAtCents: 1299,
      savingsCents: 300,
    })
  })

  it('preserves quantities when switching variants and counts products rather than variants', () => {
    let state = createInitialBundleState(catalog)
    state = reduce(state, {
      type: 'select-variant',
      productId: 'camera',
      variantId: 'black',
    })
    state = reduce(state, {
      type: 'change-quantity',
      variantId: 'black',
      delta: 2,
    })
    state = reduce(state, {
      type: 'select-variant',
      productId: 'camera',
      variantId: 'white',
    })

    expect(state.activeVariantByProductId.camera).toBe('white')
    expect(state.quantitiesByVariantId).toMatchObject({ white: 1, black: 2 })
    expect(selectStepCount(catalog, state, 'cameras')).toBe(1)
    expect(
      selectReviewGroups(catalog, state).Cameras.map((line) => [
        line.variant.id,
        line.quantity,
      ]),
    ).toEqual([
      ['white', 1],
      ['black', 2],
    ])
  })

  it('rejects invalid values and unknown variants and clamps quantities to their limits', () => {
    const initial = createInitialBundleState(catalog)
    for (const quantity of [NaN, Infinity, 1.2, Number.MAX_SAFE_INTEGER + 1]) {
      expect(
        reduce(initial, { type: 'set-quantity', variantId: 'white', quantity }),
      ).toBe(initial)
    }
    expect(
      reduce(initial, {
        type: 'set-quantity',
        variantId: 'missing',
        quantity: 1,
      }),
    ).toBe(initial)
    const capped = reduce(initial, {
      type: 'set-quantity',
      variantId: 'white',
      quantity: 100,
    })
    expect(capped.quantitiesByVariantId.white).toBe(3)
    const zero = reduce(capped, {
      type: 'change-quantity',
      variantId: 'white',
      delta: -100,
    })
    expect(zero.quantitiesByVariantId.white ?? 0).toBe(0)
  })

  it('manages the required hub whenever a sensor is present', () => {
    const initial = createInitialBundleState(catalog)
    expect(initial.quantitiesByVariantId.hub).toBe(1)
    expect(selectStepCount(catalog, initial, 'sensors')).toBe(2)
    expect(
      reduce(initial, { type: 'set-quantity', variantId: 'hub', quantity: 0 }),
    ).toBe(initial)
    const withoutSensor = reduce(initial, {
      type: 'set-quantity',
      variantId: 'sensor',
      quantity: 0,
    })
    expect(withoutSensor.quantitiesByVariantId.hub).toBeUndefined()
    expect(
      reduce(withoutSensor, {
        type: 'set-quantity',
        variantId: 'sensor',
        quantity: 1,
      }).quantitiesByVariantId.hub,
    ).toBe(1)
  })

  it('limits subscriptions to one and replaces an existing monthly selection', () => {
    const initial = createInitialBundleState(catalog)
    const next = reduce(initial, {
      type: 'set-quantity',
      variantId: 'other-plan',
      quantity: 8,
    })
    expect(next.quantitiesByVariantId.plan).toBeUndefined()
    expect(next.quantitiesByVariantId['other-plan']).toBe(1)
    expect(selectStepCount(catalog, next, 'plan')).toBe(1)
  })

  it('groups and prices lines, keeping shipping and recurring charges separate', () => {
    const state = reduce(createInitialBundleState(catalog), {
      type: 'set-quantity',
      variantId: 'accessory',
      quantity: 2,
    })
    const groups = selectReviewGroups(catalog, state)
    expect(Object.keys(groups)).toEqual([
      'Cameras',
      'Sensors',
      'Accessories',
      'Plan',
    ])
    expect(
      groups.Sensors.find((line) => line.variant.id === 'hub')?.isRequired,
    ).toBe(true)
    expect(selectPrices(catalog, state)).toEqual({
      oneTime: { totalCents: 12992, compareAtCents: 17383, savingsCents: 4391 },
      monthly: { totalCents: 999, compareAtCents: 1299, savingsCents: 300 },
      shipping: { totalCents: 0, compareAtCents: 599, savingsCents: 599 },
    })
  })

  it('does not charge shipping for a subscription-only bundle', () => {
    let state = createInitialBundleState(catalog)
    state = reduce(state, {
      type: 'set-quantity',
      variantId: 'white',
      quantity: 0,
    })
    state = reduce(state, {
      type: 'set-quantity',
      variantId: 'sensor',
      quantity: 0,
    })
    expect(selectPrices(catalog, state)).toEqual({
      oneTime: { totalCents: 0, compareAtCents: 0, savingsCents: 0 },
      monthly: { totalCents: 999, compareAtCents: 1299, savingsCents: 300 },
      shipping: null,
    })
  })

  it('opens the first step and navigates in the written order', () => {
    let state = createInitialBundleState(catalog)
    expect(state.openStep).toBe('cameras')
    state = reduce(state, { type: 'advance-step', step: 'cameras' })
    expect(state.openStep).toBe('plan')
    state = reduce(state, { type: 'toggle-step', step: 'plan' })
    expect(state.openStep).toBeNull()
  })
})
