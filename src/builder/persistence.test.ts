import { afterEach, describe, expect, it, vi } from 'vitest'
import data from '../../data/db.json'
import { validateCatalog } from '../catalog/catalog'
import { selectPrices } from './selectors'
import { bundleReducer, createInitialBundleState } from './state'
import { BUNDLE_STORAGE_KEY, loadSavedBundle, saveBundle } from './persistence'

const catalog = validateCatalog(data.catalog)
const white = 'wyze-cam-v4-white'
const black = 'wyze-cam-v4-black'
const sensor = 'wyze-sense-motion-sensor-standard'
const hub = 'wyze-sense-hub-included'
const plan = 'cam-unlimited-monthly'

afterEach(() => {
  vi.restoreAllMocks()
  window.localStorage.clear()
})

describe('bundle persistence', () => {
  it('starts from the catalog defaults when nothing was saved', () => {
    expect(loadSavedBundle(catalog)).toEqual(createInitialBundleState(catalog))
  })

  it('round trips an explicit snapshot with variant, sensor and plan selections', () => {
    let state = createInitialBundleState(catalog)
    for (const [variantId, quantity] of [
      [white, 2],
      [black, 3],
      [sensor, 2],
      [plan, 1],
    ] as const) {
      state = bundleReducer(catalog, state, {
        type: 'set-quantity',
        variantId,
        quantity,
      })
    }
    state = bundleReducer(catalog, state, {
      type: 'select-variant',
      productId: 'wyze-cam-v4',
      variantId: black,
    })
    state = bundleReducer(catalog, state, {
      type: 'toggle-step',
      step: 'cameras',
    })

    expect(saveBundle(catalog, state)).toBe(true)
    const saved = JSON.parse(window.localStorage.getItem(BUNDLE_STORAGE_KEY)!)
    expect(saved.version).toBe(1)
    expect(saved.quantitiesByVariantId).not.toHaveProperty(hub)
    expect(saved).not.toHaveProperty('prices')
    const restored = loadSavedBundle(catalog)
    expect(restored).toEqual(state)
    expect(restored.openStep).toBeNull()
    expect(restored.quantitiesByVariantId).toMatchObject({
      [white]: 2,
      [black]: 3,
      [sensor]: 2,
      [hub]: 1,
      [plan]: 1,
    })
    expect(selectPrices(catalog, restored)).toEqual(
      selectPrices(catalog, state),
    )

    const edited = bundleReducer(catalog, state, {
      type: 'set-quantity',
      variantId: black,
      quantity: 5,
    })
    expect(edited.quantitiesByVariantId[black]).toBe(5)
    expect(loadSavedBundle(catalog).quantitiesByVariantId[black]).toBe(3)
  })

  it.each([
    '{',
    'null',
    '[]',
    JSON.stringify({ version: 2 }),
    JSON.stringify({ version: 1, quantitiesByVariantId: [] }),
    JSON.stringify({
      version: 1,
      quantitiesByVariantId: {},
      activeVariantByProductId: {},
    }),
  ])('uses defaults for a malformed or unsupported snapshot', (stored) => {
    window.localStorage.setItem(BUNDLE_STORAGE_KEY, stored)
    expect(loadSavedBundle(catalog)).toEqual(createInitialBundleState(catalog))
  })

  it('reconciles entries against the catalog and derives required products', () => {
    window.localStorage.setItem(
      BUNDLE_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        quantitiesByVariantId: {
          [white]: 500,
          [black]: 1.5,
          [sensor]: 2,
          [hub]: 0,
          [plan]: 9,
          removed: 4,
        },
        activeVariantByProductId: {
          'wyze-cam-v4': 'removed',
          removed: black,
        },
        openStep: 'removed',
      }),
    )
    const restored = loadSavedBundle(catalog)
    expect(restored.quantitiesByVariantId).toEqual({
      [white]: 99,
      [sensor]: 2,
      [hub]: 1,
      [plan]: 1,
    })
    expect(restored.activeVariantByProductId['wyze-cam-v4']).toBe(white)
    expect(restored.openStep).toBe('cameras')
  })

  it('keeps only the first valid monthly selection in catalog order', () => {
    const multiPlanCatalog = structuredClone(catalog)
    const product = multiPlanCatalog.products.find(
      (item) => item.id === 'cam-unlimited',
    )!
    product.variants.push({ ...product.variants[0], id: 'other-monthly' })
    window.localStorage.setItem(
      BUNDLE_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        quantitiesByVariantId: { 'other-monthly': 1, [plan]: 1 },
        activeVariantByProductId: {},
        openStep: 'plan',
      }),
    )
    expect(loadSavedBundle(multiPlanCatalog).quantitiesByVariantId).toEqual({
      [plan]: 1,
    })
  })

  it('recovers from storage read and write failures', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('unavailable')
    })
    expect(loadSavedBundle(catalog)).toEqual(createInitialBundleState(catalog))
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    expect(saveBundle(catalog, createInitialBundleState(catalog))).toBe(false)
  })

  it('recovers when the localStorage property itself is unavailable', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(loadSavedBundle(catalog)).toEqual(createInitialBundleState(catalog))
    expect(saveBundle(catalog, createInitialBundleState(catalog))).toBe(false)
  })
})
