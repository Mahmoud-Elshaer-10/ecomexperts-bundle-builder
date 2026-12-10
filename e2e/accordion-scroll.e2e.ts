import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

const camerasName = /^Choose your cameras/
const planName = /^Choose your plan/
const sensorsName = /^Choose your sensors/
const protectionName = /^Add extra protection/

async function expectStepInViewport(page: Page, name: RegExp) {
  const header = page.getByRole('button', { name })
  await expect(header).toHaveAttribute('aria-expanded', 'true')
  await expect(header).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('region', { name })).toBeInViewport()
}

async function positionTrigger(trigger: Locator, near: 'top' | 'bottom') {
  await trigger.evaluate((button, near) => {
    const { top, bottom } = button.getBoundingClientRect()
    // Leave some of the preceding panel visible above the trigger.
    const offset = near === 'top' ? top - 120 : bottom - window.innerHeight + 8
    window.scrollBy({ top: offset, behavior: 'instant' })
  }, near)
  await expect(trigger).toBeInViewport({ ratio: 1 })
}

for (const [width, height] of [
  [390, 844],
  [320, 568],
] as const) {
  test.describe(`${width}px mobile accordion`, () => {
    test.use({ viewport: { width, height }, isMobile: true, hasTouch: true })

    test.beforeEach(async ({ page }) => {
      await page.goto('/')
      await expect(
        page.getByRole('button', { name: camerasName }),
      ).toHaveAttribute('aria-expanded', 'true')
      await page.evaluate(async () => {
        await document.fonts.ready
      })
    })

    for (const [path, triggerName] of [
      ['Next', 'Next: Choose your plan'],
      ['the Plan header', planName],
    ] as const) {
      test(`keeps Plan in view after tapping ${path}`, async ({ page }) => {
        const trigger = page.getByRole('button', { name: triggerName })
        await positionTrigger(trigger, 'top')
        await trigger.tap()

        await expectStepInViewport(page, planName)
        await expect(
          page.getByRole('button', { name: camerasName }),
        ).toHaveAttribute('aria-expanded', 'false')
      })

      test(`keeps keyboard focus and selection after activating ${path}`, async ({
        page,
      }) => {
        const camera = page.getByRole('article', {
          name: 'Wyze Cam v4',
          exact: true,
        })
        await camera.getByRole('button', { name: 'Black', exact: true }).tap()
        await camera
          .getByRole('button', { name: 'Increase Wyze Cam v4 Black quantity' })
          .tap()

        const plan = page.getByRole('button', { name: planName })
        const trigger = page.getByRole('button', { name: triggerName })
        const viaNext = path === 'Next'
        await positionTrigger(trigger, viaNext ? 'bottom' : 'top')
        await trigger.focus()
        if (viaNext) await expect(plan).not.toBeInViewport()
        await page.keyboard.press('Enter')

        await expectStepInViewport(page, planName)
        await expect(plan).toBeFocused()
        await page.keyboard.press('Tab')
        await expect(
          page
            .getByRole('region', { name: planName })
            .getByRole('button', { name: 'Decrease Cam Unlimited quantity' }),
        ).toBeFocused()
        await expect(
          page
            .getByRole('complementary', { name: 'Your security system' })
            .getByRole('group', { name: 'Wyze Cam v4 Black quantity' }),
        ).toHaveText('1')
      })
    }

    test('preserves scroll when the destination is already in view', async ({
      page,
    }) => {
      await page.getByRole('button', { name: camerasName }).tap()
      const plan = page.getByRole('button', { name: planName })
      await expect(plan).toBeInViewport({ ratio: 1 })
      const before = await page.evaluate(() => window.scrollY)

      await plan.tap()

      await expectStepInViewport(page, planName)
      expect(await page.evaluate(() => window.scrollY)).toBe(before)
    })

    test('brings a later destination into view', async ({ page }) => {
      await page.getByRole('button', { name: camerasName }).tap()
      await page.getByRole('button', { name: planName }).tap()
      const next = page.getByRole('button', {
        name: 'Next: Choose your sensors',
      })
      await positionTrigger(next, 'top')
      await next.tap()

      await expectStepInViewport(page, sensorsName)
    })

    test('keeps the initial scroll position when restoring a saved step', async ({
      page,
      context,
    }) => {
      expect(await page.evaluate(() => window.scrollY)).toBe(0)
      await page.getByRole('button', { name: camerasName }).tap()
      await page.getByRole('button', { name: protectionName }).tap()
      const review = page.getByRole('complementary', {
        name: 'Your security system',
      })
      await review
        .getByRole('button', { name: 'Save my system for later' })
        .tap()
      await expect(review.getByRole('status')).toHaveText(
        'System saved on this device.',
      )

      const restored = await context.newPage()
      await restored.setViewportSize({ width, height: 300 })
      await restored.goto('/')
      const protection = restored.getByRole('button', { name: protectionName })
      await expect(protection).toHaveAttribute('aria-expanded', 'true')
      await expect(protection).not.toBeInViewport()
      expect(await restored.evaluate(() => window.scrollY)).toBe(0)
    })
  })
}
