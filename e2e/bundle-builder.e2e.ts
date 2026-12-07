import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('shows the initial configuration and keeps camera variant quantities independent', async ({
  page,
}) => {
  const cameras = page.getByRole('button', { name: /choose your cameras/i })
  const review = page.getByRole('complementary', {
    name: 'Your security system',
  })
  const camera = page.getByRole('article', { name: 'Wyze Cam v4' })
  const whiteQuantity = 'Wyze Cam v4 White quantity'
  const blackQuantity = 'Wyze Cam v4 Black quantity'

  await expect(cameras).toHaveAttribute('aria-expanded', 'true')
  await expect(cameras).toContainText('2 selected')
  await expect(page.getByRole('article')).toHaveCount(5)
  await expect(review.getByRole('group', { name: whiteQuantity })).toHaveText(
    '1',
  )
  await expect(
    review.getByRole('group', { name: 'Wyze Cam Pan v3 White quantity' }),
  ).toHaveText('2')
  await expect(
    review.getByRole('group', { name: 'Wyze Sense Motion Sensor quantity' }),
  ).toHaveText('2')
  await expect(
    review.getByRole('group', { name: 'Wyze Sense Hub quantity' }),
  ).toHaveText('1')
  await expect(
    review.getByRole('group', { name: 'Wyze MicroSD Card (256GB) quantity' }),
  ).toHaveText('2')
  await expect(
    review.getByRole('group', { name: 'Cam Unlimited quantity' }),
  ).toHaveText('1')
  await expect(review.getByText('$199.88', { exact: true })).toBeVisible()
  await expect(review.getByText('$253.79', { exact: true })).toBeVisible()
  await expect(review.getByText('Plus $9.99/month')).toBeVisible()
  await expect(review.getByText(/saving \$53\.91/)).toBeVisible()

  await camera
    .getByRole('button', { name: 'Increase ' + whiteQuantity })
    .click()
  await camera.getByRole('button', { name: 'Black', exact: true }).click()
  await expect(camera.getByRole('group', { name: blackQuantity })).toHaveText(
    '0',
  )
  await camera
    .getByRole('button', { name: 'Increase ' + blackQuantity })
    .click()
  await camera
    .getByRole('button', { name: 'Increase ' + blackQuantity })
    .click()

  await expect(review.getByRole('group', { name: whiteQuantity })).toHaveText(
    '2',
  )
  await expect(review.getByRole('group', { name: blackQuantity })).toHaveText(
    '2',
  )
  await expect(cameras).toContainText('2 selected')
  await expect(review.getByText('$283.82', { exact: true })).toBeVisible()
  await review
    .getByRole('button', { name: 'Decrease ' + blackQuantity })
    .click()
  await expect(camera.getByRole('group', { name: blackQuantity })).toHaveText(
    '1',
  )
  await expect(review.getByRole('group', { name: blackQuantity })).toHaveText(
    '1',
  )
  await expect(review.getByText('$255.84', { exact: true })).toBeVisible()
  await expect(review.getByText(/saving \$69\.91/)).toBeVisible()

  await camera.getByRole('button', { name: 'White', exact: true }).click()
  await expect(camera.getByRole('group', { name: whiteQuantity })).toHaveText(
    '2',
  )
})

test('navigates all four steps while preserving selections', async ({
  page,
}) => {
  const camera = page.getByRole('article', { name: 'Wyze Cam v4' })
  await camera.getByRole('button', { name: 'Black', exact: true }).click()
  await camera
    .getByRole('button', { name: 'Increase Wyze Cam v4 Black quantity' })
    .click()

  await page.getByRole('button', { name: 'Next: Choose your plan' }).click()
  await expect(
    page.getByRole('region', { name: /choose your plan/i }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Next: Choose your sensors' }).click()
  await expect(
    page.getByRole('region', { name: /choose your sensors/i }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Next: Add extra protection' }).click()
  await expect(
    page.getByRole('region', { name: /add extra protection/i }),
  ).toBeVisible()
  await expect(
    page
      .getByRole('article', { name: 'Wyze MicroSD Card (256GB)' })
      .getByRole('group', { name: 'Wyze MicroSD Card (256GB) quantity' }),
  ).toHaveText('2')
  await page.getByRole('button', { name: /choose your cameras/i }).click()
  await expect(
    camera.getByRole('button', { name: 'Black', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')
  await expect(
    camera.getByRole('group', { name: 'Wyze Cam v4 Black quantity' }),
  ).toHaveText('1')
})

test('enforces the sensor hub relationship and monthly plan limit', async ({
  page,
}) => {
  const review = page.getByRole('complementary', {
    name: 'Your security system',
  })
  const hubDecrease = review.getByRole('button', {
    name: 'Decrease Wyze Sense Hub quantity',
  })
  const hubIncrease = review.getByRole('button', {
    name: 'Increase Wyze Sense Hub quantity',
  })
  const removeSensor = review.getByRole('button', {
    name: 'Decrease Wyze Sense Motion Sensor quantity',
  })
  const increasePlan = review.getByRole('button', {
    name: 'Increase Cam Unlimited quantity',
  })

  await expect(hubDecrease).toBeDisabled()
  await expect(hubIncrease).toBeDisabled()
  await expect(increasePlan).toBeDisabled()
  await removeSensor.click()
  await expect(hubDecrease).toBeDisabled()
  await removeSensor.click()
  await expect(hubDecrease).toHaveCount(0)
  await page.getByRole('button', { name: /choose your sensors/i }).click()
  const sensor = page.getByRole('article', { name: 'Wyze Sense Motion Sensor' })
  await sensor
    .getByRole('button', { name: 'Increase Wyze Sense Motion Sensor quantity' })
    .click()
  await expect(hubDecrease).toBeDisabled()
  await expect(
    review.getByRole('group', { name: 'Wyze Sense Hub quantity' }),
  ).toHaveText('1')

  await review
    .getByRole('button', { name: 'Decrease Cam Unlimited quantity' })
    .click()
  await expect(review.getByText('Plus $9.99/month')).toHaveCount(0)
  await page.getByRole('button', { name: /choose your plan/i }).click()
  const plan = page.getByRole('article', { name: 'Cam Unlimited' })
  await plan
    .getByRole('button', { name: 'Increase Cam Unlimited quantity' })
    .click()
  await expect(
    plan.getByRole('button', { name: 'Increase Cam Unlimited quantity' }),
  ).toBeDisabled()
  await expect(review.getByText('Plus $9.99/month')).toBeVisible()
})
