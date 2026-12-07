import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import database from '../../data/db.json'
import { validateCatalog } from '../catalog/catalog'
import { BuilderScreen } from './BuilderScreen'
import { BundleProvider } from './BundleContext'
import { BUNDLE_STORAGE_KEY } from './persistence'

const catalog = validateCatalog(database.catalog)

function renderBuilder() {
  return render(
    <BundleProvider catalog={catalog}>
      <BuilderScreen />
    </BundleProvider>,
  )
}

afterEach(() => {
  vi.restoreAllMocks()
  window.localStorage.removeItem(BUNDLE_STORAGE_KEY)
})

function review() {
  return within(
    screen.getByRole('complementary', { name: 'Your security system' }),
  )
}

function card(name: string) {
  return screen.getByRole('article', { name })
}

function quantityButton(scope: HTMLElement, name: string) {
  return within(scope).getByRole('button', { name })
}

describe('builder and review', () => {
  it('uses the catalog plan name in both the product card and review', () => {
    const renamedCatalog = structuredClone(catalog)
    const plan = renamedCatalog.products.find(
      (product) => product.id === 'cam-unlimited',
    )!
    plan.name = 'Secure Complete Plus'

    render(
      <BundleProvider catalog={renamedCatalog}>
        <BuilderScreen />
      </BundleProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: /^Choose your plan/ }))
    expect(
      within(card('Secure Complete Plus')).getByRole('heading', {
        name: 'Secure Complete Plus',
      }),
    ).toBeVisible()
    const reviewRow = review()
      .getByRole('group', { name: 'Secure Complete Plus quantity' })
      .closest('li')
    expect(reviewRow).toBeVisible()
    expect(reviewRow).toHaveTextContent('Secure Complete Plus')
    expect(reviewRow).not.toHaveTextContent('Cam Unlimited')
  })

  it('identifies original and payable prices for review items, shipping, and totals', () => {
    renderBuilder()
    const reviewPanel = review()
    const cameraRow = reviewPanel
      .getByRole('group', { name: 'Wyze Cam v4 White quantity' })
      .closest('li')!
    const planRow = reviewPanel
      .getByRole('group', { name: 'Cam Unlimited quantity' })
      .closest('li')!
    const shipping = reviewPanel
      .getByText('Fast Shipping')
      .closest('div')!.parentElement!
    const total = reviewPanel.getByText('One-time total').parentElement!

    expect(cameraRow).toHaveTextContent('Original price $35.98')
    expect(cameraRow).toHaveTextContent('Current price $27.98')
    expect(planRow).toHaveTextContent('Original price $12.99/mo')
    expect(planRow).toHaveTextContent('Current price $9.99/mo')
    expect(shipping).toHaveTextContent('Original price $5.99')
    expect(shipping).toHaveTextContent('Current price FREE')
    expect(total).toHaveTextContent('Original total $253.79')
    expect(total).toHaveTextContent('Current total $199.88')
  })

  it('confirms checkout without changing the current bundle or saved snapshot', () => {
    renderBuilder()
    fireEvent.click(
      review().getByRole('button', { name: 'Save my system for later' }),
    )
    const snapshot = window.localStorage.getItem(BUNDLE_STORAGE_KEY)
    expect(snapshot).not.toBeNull()
    const camera = card('Wyze Cam v4')
    const black = within(camera).getByRole('button', { name: 'Black' })
    fireEvent.click(black)
    fireEvent.click(
      quantityButton(camera, 'Increase Wyze Cam v4 Black quantity'),
    )
    const writeStorage = vi.spyOn(Storage.prototype, 'setItem')

    const checkout = review().getByRole('button', { name: 'Checkout' })
    expect(checkout).toBeEnabled()
    fireEvent.click(checkout)

    expect(review().getByRole('status')).toHaveTextContent('System confirmed.')
    expect(black).toHaveAttribute('aria-pressed', 'true')
    expect(
      review().getByRole('group', { name: 'Wyze Cam v4 Black quantity' }),
    ).toHaveTextContent(/^1$/)
    expect(
      review().getByRole('group', { name: 'Wyze Cam v4 White quantity' }),
    ).toHaveTextContent(/^1$/)
    expect(review().getByText('$227.86')).toBeInTheDocument()
    expect(review().getByText(/saving \$61.91/)).toBeInTheDocument()
    expect(review().getByText('Plus $9.99/month')).toBeInTheDocument()
    expect(writeStorage).not.toHaveBeenCalled()
    expect(window.localStorage.getItem(BUNDLE_STORAGE_KEY)).toBe(snapshot)
  })

  it('enables checkout only while a valid selection is present', () => {
    window.localStorage.setItem(
      BUNDLE_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        quantitiesByVariantId: {
          'wyze-sense-hub-included': 1,
          'wyze-cam-v4-white': 1.5,
          'removed-variant': 1,
        },
        activeVariantByProductId: {},
        openStep: 'plan',
      }),
    )
    renderBuilder()

    const checkout = review().getByRole('button', { name: 'Checkout' })
    const status = review().getByRole('status')
    expect(review().getByText('$0.00')).toBeInTheDocument()
    expect(checkout).toBeDisabled()
    fireEvent.click(checkout)
    expect(status).toBeEmptyDOMElement()

    fireEvent.click(
      quantityButton(card('Cam Unlimited'), 'Increase Cam Unlimited quantity'),
    )
    expect(checkout).toBeEnabled()
    fireEvent.click(checkout)
    expect(status).toHaveTextContent('System confirmed.')

    fireEvent.click(
      review().getByRole('button', { name: 'Decrease Cam Unlimited quantity' }),
    )
    expect(checkout).toBeDisabled()
    expect(status).toBeEmptyDOMElement()
  })

  it('restores the explicitly saved bundle after a fresh mount', () => {
    const { unmount } = renderBuilder()
    const camera = card('Wyze Cam v4')
    const whiteQuantity = 'Wyze Cam v4 White quantity'
    const blackQuantity = 'Wyze Cam v4 Black quantity'
    const sensorQuantity = 'Wyze Sense Motion Sensor quantity'
    const camerasStep = () =>
      screen.getByRole('button', { name: /choose your cameras/i })
    const sensorsStep = () =>
      screen.getByRole('button', { name: /choose your sensors/i })
    const save = review().getByRole('button', {
      name: 'Save my system for later',
    })

    expect(window.localStorage.getItem(BUNDLE_STORAGE_KEY)).toBeNull()
    fireEvent.click(quantityButton(camera, 'Increase ' + whiteQuantity))
    fireEvent.click(within(camera).getByRole('button', { name: 'Black' }))
    fireEvent.click(quantityButton(camera, 'Increase ' + blackQuantity))
    fireEvent.click(sensorsStep())
    fireEvent.click(
      quantityButton(
        card('Wyze Sense Motion Sensor'),
        'Increase ' + sensorQuantity,
      ),
    )
    expect(window.localStorage.getItem(BUNDLE_STORAGE_KEY)).toBeNull()
    const total =
      review().getByText('One-time total').parentElement?.textContent
    const savings = review().getByText(/you’re saving/i).textContent

    fireEvent.click(save)
    expect(review().getByRole('status')).toHaveTextContent('System saved')
    const snapshot = window.localStorage.getItem(BUNDLE_STORAGE_KEY)
    expect(snapshot).not.toBeNull()

    fireEvent.click(camerasStep())
    fireEvent.click(
      quantityButton(card('Wyze Cam v4'), 'Increase ' + blackQuantity),
    )
    fireEvent.click(
      review().getByRole('button', { name: 'Decrease Cam Unlimited quantity' }),
    )
    expect(window.localStorage.getItem(BUNDLE_STORAGE_KEY)).toBe(snapshot)

    unmount()
    renderBuilder()

    expect(sensorsStep()).toHaveAttribute('aria-expanded', 'true')
    expect(
      within(card('Wyze Sense Motion Sensor')).getByRole('group', {
        name: sensorQuantity,
      }),
    ).toHaveTextContent(/^3$/)
    expect(review().getByText('Plus $9.99/month')).toBeInTheDocument()
    expect(
      review().getByRole('button', {
        name: 'Decrease Wyze Sense Hub quantity',
      }),
    ).toBeDisabled()
    expect(
      review().getByText('One-time total').parentElement?.textContent,
    ).toBe(total)
    expect(review().getByText(/you’re saving/i).textContent).toBe(savings)
    expect(
      review().getByRole('group', { name: whiteQuantity }),
    ).toHaveTextContent(/^2$/)
    expect(
      review().getByRole('group', { name: blackQuantity }),
    ).toHaveTextContent(/^1$/)

    fireEvent.click(camerasStep())
    expect(
      within(card('Wyze Cam v4')).getByRole('button', { name: 'Black' }),
    ).toHaveAttribute('aria-pressed', 'true')
  })

  it('reports a save failure and leaves the previous snapshot available', () => {
    renderBuilder()
    const save = review().getByRole('button', {
      name: 'Save my system for later',
    })
    fireEvent.click(save)
    const snapshot = window.localStorage.getItem(BUNDLE_STORAGE_KEY)
    expect(snapshot).not.toBeNull()

    fireEvent.click(
      quantityButton(
        card('Wyze Cam v4'),
        'Increase Wyze Cam v4 White quantity',
      ),
    )
    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new Error('Storage quota exceeded')
    })
    fireEvent.click(save)

    expect(review().getByRole('status')).toHaveTextContent('Couldn’t save')
    expect(window.localStorage.getItem(BUNDLE_STORAGE_KEY)).toBe(snapshot)
    expect(save).toBeEnabled()
    expect(review().getByText('$227.86')).toBeInTheDocument()
  })

  it('starts on cameras and advances through the approved step order', () => {
    renderBuilder()

    const cameras = screen.getByRole('button', { name: /choose your cameras/i })
    const plan = screen.getByRole('button', {
      name: /choose your plan/i,
      expanded: false,
    })
    expect(cameras).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getAllByRole('article')).toHaveLength(5)
    expect(
      screen.getByRole('region', { name: /choose your cameras/i }),
    ).toHaveAttribute('id', cameras.getAttribute('aria-controls'))

    fireEvent.click(
      screen.getByRole('button', { name: 'Next: Choose your plan' }),
    )
    expect(cameras).toHaveAttribute('aria-expanded', 'false')
    expect(plan).toHaveAttribute('aria-expanded', 'true')
    expect(plan).toHaveFocus()

    fireEvent.click(
      screen.getByRole('button', { name: 'Next: Choose your sensors' }),
    )
    expect(
      screen.getByRole('region', { name: /choose your sensors/i }),
    ).toBeVisible()
    fireEvent.click(
      screen.getByRole('button', { name: 'Next: Add extra protection' }),
    )
    expect(
      screen.getByRole('region', { name: /add extra protection/i }),
    ).toBeVisible()
    expect(
      screen.queryByRole('button', { name: /^Next:/ }),
    ).not.toBeInTheDocument()
  })

  it('moves keyboard focus between headers and preserves the open state until activation', () => {
    renderBuilder()

    const cameras = screen.getByRole('button', { name: /choose your cameras/i })
    const plan = screen.getByRole('button', { name: /^Choose your plan/ })
    cameras.focus()
    fireEvent.keyDown(cameras, { key: 'ArrowDown' })
    expect(plan).toHaveFocus()
    expect(cameras).toHaveAttribute('aria-expanded', 'true')
    expect(plan).toHaveAttribute('aria-expanded', 'false')

    fireEvent.keyDown(plan, { key: 'End' })
    const protection = screen.getByRole('button', {
      name: /^Add extra protection/,
    })
    expect(protection).toHaveFocus()
    fireEvent.keyDown(protection, { key: 'ArrowDown' })
    expect(cameras).toHaveFocus()

    fireEvent.click(cameras)
    expect(cameras).toHaveAttribute('aria-expanded', 'false')
    expect(
      screen.queryByRole('region', { name: /choose your cameras/i }),
    ).not.toBeInTheDocument()
  })

  it('keeps quantities per variant and creates two review lines while counting one product', () => {
    renderBuilder()

    const camera = card('Wyze Cam v4')
    const black = within(camera).getByRole('button', { name: 'Black' })
    fireEvent.click(black)
    expect(black).toHaveAttribute('aria-pressed', 'true')
    expect(
      quantityButton(camera, 'Decrease Wyze Cam v4 Black quantity'),
    ).toBeDisabled()
    expect(camera).toHaveAttribute('data-selected', 'true')

    fireEvent.click(
      quantityButton(camera, 'Increase Wyze Cam v4 Black quantity'),
    )
    expect(
      review().getByRole('button', {
        name: 'Decrease Wyze Cam v4 Black quantity',
      }),
    ).toBeEnabled()
    expect(
      review().getByRole('button', {
        name: 'Decrease Wyze Cam v4 White quantity',
      }),
    ).toBeEnabled()
    expect(
      screen.getByRole('button', { name: /choose your cameras.*2 selected/i }),
    ).toBeInTheDocument()

    fireEvent.click(within(camera).getByRole('button', { name: 'White' }))
    expect(
      within(camera).getByRole('group', { name: 'Wyze Cam v4 White quantity' }),
    ).toHaveTextContent('1')
    fireEvent.click(
      review().getByRole('button', {
        name: 'Decrease Wyze Cam v4 Black quantity',
      }),
    )
    expect(
      review().queryByRole('button', {
        name: 'Decrease Wyze Cam v4 Black quantity',
      }),
    ).not.toBeInTheDocument()
    expect(
      review().getByRole('heading', { name: 'Your security system' }),
    ).toHaveFocus()
    expect(
      within(camera).getByRole('group', { name: 'Wyze Cam v4 White quantity' }),
    ).toHaveTextContent('1')
  })

  it('synchronizes both quantity controls and recalculates totals without changing the plan', () => {
    renderBuilder()

    const camera = card('Wyze Cam v4')
    const whiteQuantity = 'Wyze Cam v4 White quantity'
    expect(review().getByText('$199.88')).toBeInTheDocument()
    expect(review().getByText('$253.79')).toBeInTheDocument()
    expect(review().getByText(/saving \$53.91/)).toBeInTheDocument()

    fireEvent.click(
      review().getByRole('button', { name: 'Increase ' + whiteQuantity }),
    )
    expect(
      within(camera).getByRole('group', { name: whiteQuantity }),
    ).toHaveTextContent('2')
    expect(review().getByText('$227.86')).toBeInTheDocument()
    expect(review().getByText('$289.77')).toBeInTheDocument()
    expect(review().getByText(/saving \$61.91/)).toBeInTheDocument()
    expect(review().getByText('Plus $9.99/month')).toBeInTheDocument()

    fireEvent.click(quantityButton(camera, 'Decrease ' + whiteQuantity))
    expect(
      review().getByRole('group', { name: whiteQuantity }),
    ).toHaveTextContent('1')
    expect(review().getByText('$199.88')).toBeInTheDocument()
  })

  it('highlights new selections and clears the highlight at zero', () => {
    renderBuilder()

    const floodlight = card('Wyze Cam Floodlight v2')
    const decrease = quantityButton(
      floodlight,
      'Decrease Wyze Cam Floodlight v2 White quantity',
    )
    expect(floodlight).toHaveAttribute('data-selected', 'false')
    expect(decrease).toBeDisabled()

    fireEvent.click(
      quantityButton(
        floodlight,
        'Increase Wyze Cam Floodlight v2 White quantity',
      ),
    )
    expect(floodlight).toHaveAttribute('data-selected', 'true')
    expect(
      screen.getByRole('button', { name: /choose your cameras.*3 selected/i }),
    ).toBeInTheDocument()

    fireEvent.click(decrease)
    expect(floodlight).toHaveAttribute('data-selected', 'false')
    expect(decrease).toBeDisabled()
  })

  it('locks the included hub and removes it when the last sensor is removed', () => {
    renderBuilder()

    const hubDecrease = 'Decrease Wyze Sense Hub quantity'
    const hubIncrease = 'Increase Wyze Sense Hub quantity'
    expect(review().getByRole('button', { name: hubDecrease })).toBeDisabled()
    expect(review().getByRole('button', { name: hubIncrease })).toBeDisabled()
    fireEvent.click(
      screen.getByRole('button', { name: /^Choose your sensors/ }),
    )

    const hub = card('Wyze Sense Hub')
    const sensor = card('Wyze Sense Motion Sensor')
    expect(quantityButton(hub, hubDecrease)).toBeDisabled()
    expect(quantityButton(hub, hubIncrease)).toBeDisabled()
    const removeSensor = quantityButton(
      sensor,
      'Decrease Wyze Sense Motion Sensor quantity',
    )
    fireEvent.click(removeSensor)
    expect(review().getByRole('button', { name: hubIncrease })).toBeDisabled()
    fireEvent.click(removeSensor)
    expect(
      review().queryByRole('button', { name: hubIncrease }),
    ).not.toBeInTheDocument()
    expect(hub).toHaveAttribute('data-selected', 'false')
    expect(
      screen.getByRole('button', { name: /choose your sensors.*0 selected/i }),
    ).toBeInTheDocument()
  })

  it('allows the optional plan to be removed but keeps its quantity capped at one', () => {
    renderBuilder()

    const increase = 'Increase Cam Unlimited quantity'
    const decrease = 'Decrease Cam Unlimited quantity'
    expect(review().getByRole('button', { name: increase })).toBeDisabled()
    fireEvent.click(review().getByRole('button', { name: decrease }))
    expect(review().queryByText(/\$9.99\/month/)).not.toBeInTheDocument()
    expect(review().getByText('$199.88')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^Choose your plan/ }))
    const plan = card('Cam Unlimited')
    fireEvent.click(quantityButton(plan, increase))
    expect(quantityButton(plan, increase)).toBeDisabled()
    expect(review().getByText('Plus $9.99/month')).toBeInTheDocument()
  })
})
