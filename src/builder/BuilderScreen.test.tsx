import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import database from '../../data/db.json'
import { validateCatalog } from '../catalog/catalog'
import { BuilderScreen } from './BuilderScreen'
import { BundleProvider } from './BundleContext'

const catalog = validateCatalog(database.catalog)

function renderBuilder() {
  render(
    <BundleProvider catalog={catalog}>
      <BuilderScreen />
    </BundleProvider>,
  )
}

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
    const plan = screen.getByRole('button', { name: 'Choose your plan' })
    cameras.focus()
    fireEvent.keyDown(cameras, { key: 'ArrowDown' })
    expect(plan).toHaveFocus()
    expect(cameras).toHaveAttribute('aria-expanded', 'true')
    expect(plan).toHaveAttribute('aria-expanded', 'false')

    fireEvent.keyDown(plan, { key: 'End' })
    const protection = screen.getByRole('button', {
      name: 'Add extra protection',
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
    fireEvent.click(screen.getByRole('button', { name: 'Choose your sensors' }))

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

    fireEvent.click(screen.getByRole('button', { name: 'Choose your plan' }))
    const plan = card('Cam Unlimited')
    fireEvent.click(quantityButton(plan, increase))
    expect(quantityButton(plan, increase)).toBeDisabled()
    expect(review().getByText('Plus $9.99/month')).toBeInTheDocument()
  })
})
