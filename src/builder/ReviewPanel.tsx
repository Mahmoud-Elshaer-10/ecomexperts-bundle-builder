import { useRef, useState } from 'react'
import { REVIEW_GROUPS } from '../catalog/catalog'
import { useBundle } from './BundleContext'
import { QuantityStepper } from './QuantityStepper'
import { selectPrices, selectReviewGroups } from './selectors'
import { getQuantityLimit } from './state'
import type { BundleState } from './state'
import { assetUrl, formatMoney } from './ui'
import styles from './ReviewPanel.module.css'

function PlanName({ name }: { name: string }) {
  const space = name.indexOf(' ')

  return (
    <span className={styles.planName}>
      {space === -1 ? (
        name
      ) : (
        <>
          {name.slice(0, space + 1)}
          <span>{name.slice(space + 1)}</span>
        </>
      )}
    </span>
  )
}

export function ReviewPanel() {
  const { catalog, state, dispatch, save } = useBundle()
  const [feedback, setFeedback] = useState<{
    state: BundleState
    message: string
  } | null>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const groups = selectReviewGroups(catalog, state)
  const prices = selectPrices(catalog, state)
  const hasShippingDiscount = (prices.shipping?.savingsCents ?? 0) > 0
  const hasOneTimeDiscount = prices.oneTime.savingsCents > 0
  const canCheckout = Object.values(groups).some((lines) =>
    lines.some((line) => !line.isRequired),
  )

  return (
    <aside className={styles.panel} aria-labelledby="review-title">
      <p className={styles.eyebrow}>Review</p>
      <div className={styles.content}>
        <header className={styles.header}>
          <h2 id="review-title" ref={title} tabIndex={-1}>
            Your security system
          </h2>
          <p>
            Review your personalized protection system designed to keep what
            matters most safe.
          </p>
        </header>

        {REVIEW_GROUPS.map((group) =>
          groups[group].length > 0 ? (
            <section
              key={group}
              className={styles.group}
              data-review-group={group}
            >
              <h3>
                {group === 'Plan' ? (
                  <>
                    <span className={styles.desktopPlanLabel}>{group}</span>
                    <span className={styles.mobilePlanLabel}>
                      Home Monitoring Plan
                    </span>
                  </>
                ) : (
                  group
                )}
              </h3>
              <ul className={styles.lines}>
                {groups[group].map((line) => {
                  const { product, variant, quantity, isRequired } = line
                  const hasVariants = product.variants.length > 1
                  const showVariant =
                    hasVariants &&
                    (variant.id !== product.defaultVariantId ||
                      groups[group].some(
                        (other) =>
                          other.product.id === product.id &&
                          other.variant.id !== variant.id,
                      ))
                  const label = hasVariants
                    ? `${product.name} ${variant.label}`
                    : product.name
                  const monthly = product.billingCadence === 'monthly'
                  const hasDiscount = line.compareAtCents > line.totalCents

                  return (
                    <li key={variant.id} className={styles.line}>
                      <div className={monthly ? styles.planItem : styles.item}>
                        <span
                          className={
                            monthly ? styles.planIcon : styles.thumbnail
                          }
                        >
                          <img src={assetUrl(variant.imagePath)} alt="" />
                        </span>
                        <span className={styles.itemName}>
                          {monthly ? (
                            <PlanName name={product.name} />
                          ) : (
                            <span className={styles.productName}>
                              {product.name}
                            </span>
                          )}
                          {isRequired && (
                            <>
                              {' '}
                              <span className={styles.required}>
                                (Required)
                              </span>
                            </>
                          )}
                          {showVariant && (
                            <span className={styles.variant}>
                              {variant.label}
                            </span>
                          )}
                        </span>
                      </div>
                      <QuantityStepper
                        appearance="review"
                        label={label}
                        quantity={quantity}
                        canDecrease={!isRequired && quantity > 0}
                        canIncrease={
                          !isRequired &&
                          quantity < getQuantityLimit(product, variant)
                        }
                        onChange={(delta, event) => {
                          if (delta < 0 && quantity === 1) {
                            title.current?.focus({
                              preventScroll: event.detail > 0,
                            })
                          }
                          dispatch({
                            type: 'change-quantity',
                            variantId: variant.id,
                            delta,
                          })
                        }}
                      />
                      <div className={styles.linePrice}>
                        {hasDiscount && (
                          <span className={styles.comparePrice}>
                            <span className={styles.visuallyHidden}>
                              Original price{' '}
                            </span>
                            <span>
                              {formatMoney(line.compareAtCents)}
                              {monthly && '/mo'}
                            </span>
                          </span>
                        )}
                        <span className={styles.salePrice}>
                          {hasDiscount && (
                            <span className={styles.visuallyHidden}>
                              Current price{' '}
                            </span>
                          )}
                          <span>
                            {line.totalCents === 0
                              ? 'FREE'
                              : formatMoney(line.totalCents)}
                            {monthly && '/mo'}
                          </span>
                        </span>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          ) : null,
        )}

        {prices.shipping && (
          <div className={styles.shipping}>
            <div className={styles.item}>
              <span className={styles.thumbnail}>
                <img src={assetUrl('assets/icons/shipping.svg')} alt="" />
              </span>
              <span>Fast Shipping</span>
            </div>
            <div className={styles.linePrice}>
              {hasShippingDiscount && (
                <span className={styles.comparePrice}>
                  <span className={styles.visuallyHidden}>Original price </span>
                  <span>{formatMoney(prices.shipping.compareAtCents)}</span>
                </span>
              )}
              <span className={styles.salePrice}>
                {hasShippingDiscount && (
                  <span className={styles.visuallyHidden}>Current price </span>
                )}
                <span>
                  {prices.shipping.totalCents === 0
                    ? 'FREE'
                    : formatMoney(prices.shipping.totalCents)}
                </span>
              </span>
            </div>
          </div>
        )}

        <div className={styles.summary}>
          <img
            className={styles.badge}
            src={assetUrl('assets/badges/satisfaction-guarantee.png')}
            alt="100% Wyze satisfaction guarantee"
          />
          <div className={styles.summaryValues}>
            <span className={styles.financing}>
              Financing details unavailable
            </span>
            <div className={styles.total} aria-live="polite" aria-atomic="true">
              <span className={styles.totalLabel}>One-time total</span>
              <span className={styles.totalAmounts}>
                {hasOneTimeDiscount && (
                  <span className={styles.compareTotal}>
                    <span className={styles.visuallyHidden}>
                      Original total{' '}
                    </span>
                    <span>{formatMoney(prices.oneTime.compareAtCents)}</span>
                  </span>
                )}
                <strong>
                  {hasOneTimeDiscount && (
                    <span className={styles.visuallyHidden}>
                      Current total{' '}
                    </span>
                  )}
                  <span>{formatMoney(prices.oneTime.totalCents)}</span>
                </strong>
              </span>
            </div>
            {prices.monthly.totalCents > 0 && (
              <p className={styles.monthly}>
                Plus {formatMoney(prices.monthly.totalCents)}/month
              </p>
            )}
          </div>
        </div>
        {prices.oneTime.savingsCents > 0 && (
          <p className={styles.savings}>
            Congrats! You’re saving {formatMoney(prices.oneTime.savingsCents)}{' '}
            on your security bundle!
          </p>
        )}
        <button
          className={styles.checkout}
          type="button"
          disabled={!canCheckout}
          onClick={() => setFeedback({ state, message: 'System confirmed.' })}
        >
          Checkout
        </button>
        <button
          className={styles.save}
          type="button"
          onClick={() =>
            setFeedback({
              state,
              message: save()
                ? 'System saved on this device.'
                : 'Couldn’t save on this device.',
            })
          }
        >
          Save my system for later
        </button>
        <p className={styles.feedback} role="status">
          {feedback?.state === state && feedback.message}
        </p>
      </div>
    </aside>
  )
}
