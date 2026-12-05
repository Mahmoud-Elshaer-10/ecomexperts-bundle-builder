import { statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import database from '../../data/db.json'
import { validateCatalog } from './catalog'

function fixture() {
  return {
    schemaVersion: 1,
    currency: 'USD',
    products: [
      {
        id: 'camera',
        name: 'Camera',
        step: 'cameras',
        reviewGroup: 'Cameras',
        billingCadence: 'one-time',
        defaultVariantId: 'camera-white',
        variants: [
          {
            id: 'camera-white',
            label: 'White',
            imagePath: 'assets/camera.png',
            priceCents: 2798,
            compareAtCents: 3598,
          },
        ],
      },
      {
        id: 'plan',
        name: 'Plan',
        step: 'plan',
        reviewGroup: 'Plan',
        billingCadence: 'monthly',
        defaultVariantId: 'plan-monthly',
        variants: [
          {
            id: 'plan-monthly',
            label: 'Monthly',
            imagePath: 'assets/plan.svg',
            priceCents: 999,
            quantityLimit: 1,
          },
        ],
      },
    ],
    initialQuantities: { 'camera-white': 1, 'plan-monthly': 1 } as Record<
      string,
      number
    >,
    shipping: { priceCents: 0, compareAtCents: 599 },
  }
}

describe('validateCatalog', () => {
  it('accepts the canonical catalog', () => {
    expect(validateCatalog(database.catalog).products.length).toBeGreaterThan(0)
  })

  it('references nonempty local images for every catalog variant', () => {
    for (const product of validateCatalog(database.catalog).products) {
      for (const variant of product.variants) {
        expect(
          statSync(join('public', variant.imagePath)).size,
        ).toBeGreaterThan(0)
        if (variant.thumbnailPath) {
          expect(
            statSync(join('public', variant.thumbnailPath)).size,
          ).toBeGreaterThan(0)
        }
      }
    }
  })

  it('accepts a valid catalog and preserves its prices and quantities', () => {
    const result = validateCatalog(fixture())
    expect(result.products[0].variants[0]).toMatchObject({
      priceCents: 2798,
      compareAtCents: 3598,
    })
    expect(result.initialQuantities['camera-white']).toBe(1)
  })

  it.each([
    null,
    {},
    { ...fixture(), currency: 'EUR' },
    { ...fixture(), products: [] },
  ])('rejects an invalid document', (value) =>
    expect(() => validateCatalog(value)).toThrow('Invalid catalog'),
  )

  it('rejects duplicate variant IDs and invalid default variants', () => {
    const duplicate = fixture()
    duplicate.products[1].variants[0].id = 'camera-white'
    duplicate.products[1].defaultVariantId = 'camera-white'
    expect(() => validateCatalog(duplicate)).toThrow('duplicate variant ID')
    const missingDefault = fixture()
    missingDefault.products[0].defaultVariantId = 'unknown'
    expect(() => validateCatalog(missingDefault)).toThrow('default variant')
  })

  it('rejects invalid prices, quantities, and reserved variant IDs', () => {
    const invalidPrice = fixture()
    invalidPrice.products[0].variants[0].priceCents = 27.98
    expect(() => validateCatalog(invalidPrice)).toThrow('priceCents')
    const invalidQuantity = fixture()
    invalidQuantity.initialQuantities['camera-white'] = -1
    expect(() => validateCatalog(invalidQuantity)).toThrow('initial quantity')
    const invalidId = fixture()
    invalidId.products[0].variants[0].id = '__proto__'
    expect(() => validateCatalog(invalidId)).toThrow('reserved')
  })

  it('rejects an unknown dependency and an over-limit subscription', () => {
    const missingDependency = fixture()
    Object.assign(missingDependency.products[0], {
      requiresVariantId: 'unknown',
    })
    expect(() => validateCatalog(missingDependency)).toThrow('required variant')
    const tooManyPlans = fixture()
    tooManyPlans.initialQuantities['plan-monthly'] = 2
    expect(() => validateCatalog(tooManyPlans)).toThrow('initial quantity')
  })

  it('rejects a remote asset and a non-HTTPS Learn More URL', () => {
    const remoteAsset = fixture()
    remoteAsset.products[0].variants[0].imagePath =
      'https://example.com/image.png'
    expect(() => validateCatalog(remoteAsset)).toThrow('local asset path')

    const nonSecureLink = fixture()
    Object.assign(nonSecureLink.products[0], {
      learnMoreUrl: 'http://example.com/',
    })
    expect(() => validateCatalog(nonSecureLink)).toThrow('HTTPS link')
  })

  it('rejects a missing or orphaned required hub in the initial selection', () => {
    const value = validateCatalog(database.catalog)
    delete value.initialQuantities['wyze-sense-hub-included']
    expect(() => validateCatalog(value)).toThrow(
      'invalid required variant quantity',
    )

    value.initialQuantities['wyze-sense-hub-included'] = 1
    delete value.initialQuantities['wyze-sense-motion-sensor-standard']
    expect(() => validateCatalog(value)).toThrow(
      'invalid required variant quantity',
    )
  })

  it('enforces one selected subscription across distinct monthly products', () => {
    const value = fixture()
    value.products.push({
      ...value.products[1],
      id: 'another-plan',
      defaultVariantId: 'another-plan-monthly',
      variants: [
        {
          id: 'another-plan-monthly',
          label: 'Monthly',
          imagePath: 'assets/plan.svg',
          priceCents: 299,
          quantityLimit: 1,
        },
      ],
    })
    value.initialQuantities['another-plan-monthly'] = 1
    expect(() => validateCatalog(value)).toThrow(
      'monthly subscription quantity exceeds one',
    )
  })
})
