import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Catalog } from '../catalog/catalog'
import { BundleProvider, useBundle } from './BundleContext'

const catalog: Catalog = {
  schemaVersion: 1,
  currency: 'USD',
  initialQuantities: { white: 1 },
  shipping: { priceCents: 0 },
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
          priceCents: 100,
        },
      ],
    },
  ],
}

function QuantityControl() {
  const { state, dispatch } = useBundle()
  return (
    <button
      onClick={() =>
        dispatch({ type: 'change-quantity', variantId: 'white', delta: 1 })
      }
    >
      Quantity {state.quantitiesByVariantId.white}
    </button>
  )
}

describe('BundleProvider', () => {
  it('shares a single reducer state across separate controls', () => {
    render(
      <BundleProvider catalog={catalog}>
        <QuantityControl />
        <QuantityControl />
      </BundleProvider>,
    )
    fireEvent.click(screen.getAllByRole('button', { name: 'Quantity 1' })[0])
    expect(screen.getAllByRole('button', { name: 'Quantity 2' })).toHaveLength(
      2,
    )
  })
})
