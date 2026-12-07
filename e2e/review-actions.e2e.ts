import { expect, test } from '@playwright/test'

test('restores the explicitly saved bundle on reload', async ({ page }) => {
  await page.goto('/')
  const review = page.getByRole('complementary', {
    name: 'Your security system',
  })
  const camera = page.getByRole('article', { name: 'Wyze Cam v4', exact: true })
  const black = camera.getByRole('button', { name: 'Black', exact: true })
  const camerasStep = page.getByRole('button', { name: /^Choose your cameras/ })
  const sensorsStep = page.getByRole('button', { name: /^Choose your sensors/ })
  const sensor = page.getByRole('article', { name: 'Wyze Sense Motion Sensor' })
  const blackQuantity = review.getByRole('group', {
    name: 'Wyze Cam v4 Black quantity',
  })
  const planPrice = review.getByText('Plus $9.99/month', { exact: true })

  await black.click()
  await camera
    .getByRole('button', { name: 'Increase Wyze Cam v4 Black quantity' })
    .click()
  await sensorsStep.click()
  await sensor
    .getByRole('button', { name: 'Increase Wyze Sense Motion Sensor quantity' })
    .click()
  await review.getByRole('button', { name: 'Save my system for later' }).click()
  await expect(review.getByRole('status')).toHaveText(
    'System saved on this device.',
  )

  await blackQuantity.getByRole('button', { name: /increase/i }).click()
  await review
    .getByRole('button', { name: 'Decrease Cam Unlimited quantity' })
    .click()
  await expect(blackQuantity).toHaveText('2')
  await expect(planPrice).toHaveCount(0)

  await page.reload()
  await expect(sensorsStep).toHaveAttribute('aria-expanded', 'true')
  await expect(
    sensor.getByRole('group', { name: 'Wyze Sense Motion Sensor quantity' }),
  ).toHaveText('3')
  await expect(blackQuantity).toHaveText('1')
  await expect(
    review.getByRole('group', { name: 'Wyze Cam v4 White quantity' }),
  ).toHaveText('1')
  await expect(review.getByText('Wyze Sense Hub (Required)')).toBeVisible()
  await expect(planPrice).toBeVisible()
  await expect(review.getByText('$257.85', { exact: true })).toBeVisible()

  await camerasStep.click()
  await expect(black).toHaveAttribute('aria-pressed', 'true')
})

test('confirms a valid checkout and disables it after all selections are removed', async ({
  page,
}) => {
  await page.goto('/')
  const review = page.getByRole('complementary', {
    name: 'Your security system',
  })
  const checkout = review.getByRole('button', { name: 'Checkout', exact: true })
  const status = review.getByRole('status')

  await checkout.click()
  await expect(status).toHaveText('System confirmed.')
  await expect(review.getByText('$199.88', { exact: true })).toBeVisible()

  for (const [name, quantity] of [
    ['Wyze Cam v4 White', 1],
    ['Wyze Cam Pan v3 White', 2],
    ['Cam Unlimited', 1],
    ['Wyze Sense Motion Sensor', 2],
    ['Wyze MicroSD Card (256GB)', 2],
  ] as const) {
    const decrease = review.getByRole('button', {
      name: `Decrease ${name} quantity`,
      exact: true,
    })
    for (let index = 0; index < quantity; index++) {
      await decrease.click()
    }
  }

  await expect(review.getByRole('listitem')).toHaveCount(0)
  await expect(review.getByText('$0.00', { exact: true })).toBeVisible()
  await expect(checkout).toBeDisabled()
  await expect(status).toBeEmpty()
})

test('keeps keyboard focus visible when removing a lower review row', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 667 })
  await page.goto('/')
  const review = page.getByRole('complementary', {
    name: 'Your security system',
  })
  const heading = review.getByRole('heading', {
    name: 'Your security system',
  })
  const decrease = review.getByRole('button', {
    name: 'Decrease Wyze MicroSD Card (256GB) quantity',
  })

  await decrease.click()
  await decrease.scrollIntoViewIfNeeded()
  await decrease.focus()
  await expect(decrease).toBeFocused()
  const headingBefore = await heading.boundingBox()
  expect(headingBefore).not.toBeNull()
  expect(headingBefore!.y + headingBefore!.height).toBeLessThan(0)

  await page.keyboard.press('Enter')
  await expect(decrease).toHaveCount(0)
  await expect(heading).toBeFocused()
  const headingAfter = await heading.boundingBox()
  expect(headingAfter).not.toBeNull()
  expect(headingAfter!.y).toBeGreaterThanOrEqual(0)
  expect(headingAfter!.y + headingAfter!.height).toBeLessThanOrEqual(667)
})

test.describe('mobile', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })

  test('keeps selected-product counts visible on collapsed steps', async ({
    page,
  }) => {
    await page.goto('/')
    const cameras = page.getByRole('button', {
      name: 'Choose your cameras 2 selected',
    })
    await expect(cameras).toHaveAttribute('aria-expanded', 'true')
    await cameras.tap()

    for (const [title, count] of [
      ['Choose your cameras', 2],
      ['Choose your plan', 1],
      ['Choose your sensors', 2],
      ['Add extra protection', 1],
    ] as const) {
      const summary = `${count} selected`
      const header = page.getByRole('button', { name: `${title} ${summary}` })
      await expect(header).toHaveAttribute('aria-expanded', 'false')
      await expect(header.getByText(summary, { exact: true })).toBeVisible()
    }
  })

  test('supports touch controls without horizontal overflow', async ({
    page,
  }) => {
    await page.goto('/')
    const review = page.getByRole('complementary', {
      name: 'Your security system',
    })
    const camera = page.getByRole('article', {
      name: 'Wyze Cam v4',
      exact: true,
    })
    await camera
      .getByRole('button', { name: 'Increase Wyze Cam v4 White quantity' })
      .tap()
    await expect(
      review.getByRole('group', { name: 'Wyze Cam v4 White quantity' }),
    ).toHaveText('2')

    await review.getByRole('button', { name: 'Save my system for later' }).tap()
    await expect(review.getByRole('status')).toHaveText(
      'System saved on this device.',
    )
    await review.getByRole('button', { name: 'Checkout', exact: true }).tap()
    await expect(review.getByRole('status')).toHaveText('System confirmed.')
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        ),
      )
      .toBe(0)
  })
})
