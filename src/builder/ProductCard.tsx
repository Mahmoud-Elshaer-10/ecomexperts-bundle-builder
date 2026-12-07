import type { Product } from '../catalog/catalog'
import { useBundle } from './BundleContext'
import { QuantityStepper } from './QuantityStepper'
import { getQuantityLimit, isRequiredVariant } from './state'
import { assetUrl, formatMoney } from './ui'
import styles from './ProductCard.module.css'

export function ProductCard({ product }: { product: Product }) {
  const { catalog, state, dispatch } = useBundle()
  const activeId = state.activeVariantByProductId[product.id]
  const activeVariant =
    product.variants.find((variant) => variant.id === activeId) ??
    product.variants[0]
  const quantity = state.quantitiesByVariantId[activeVariant.id] ?? 0
  const isSelected = product.variants.some(
    (variant) => (state.quantitiesByVariantId[variant.id] ?? 0) > 0,
  )
  const isRequired = isRequiredVariant(catalog, activeVariant.id)
  const quantityLabel =
    product.variants.length > 1
      ? `${product.name} ${activeVariant.label}`
      : product.name
  const cadence = product.billingCadence === 'monthly' ? '/mo' : ''

  return (
    <article
      aria-labelledby={`product-${product.id}`}
      className={`${styles.card} ${isSelected ? styles.selected : ''}`}
      data-selected={isSelected}
    >
      {product.badge && (
        <span
          className={styles.badge}
          data-savings={product.badge.startsWith('Save ') || undefined}
        >
          {product.badge}
        </span>
      )}
      <div className={styles.imageContainer}>
        <img
          alt=""
          className={styles.productImage}
          src={assetUrl(activeVariant.imagePath)}
        />
      </div>
      <div className={styles.content}>
        <h3 className={styles.name} id={`product-${product.id}`}>
          {product.name}
        </h3>
        {(product.description || product.learnMoreUrl) && (
          <p className={styles.description}>
            {product.description}{' '}
            {product.learnMoreUrl && (
              <a
                aria-label={`Learn more about ${product.name}`}
                href={product.learnMoreUrl}
              >
                Learn More
              </a>
            )}
          </p>
        )}
        {product.variants.length > 1 && (
          <div
            aria-label={`Choose a variant for ${product.name}`}
            className={styles.variants}
            role="group"
          >
            {product.variants.map((variant) => (
              <button
                aria-pressed={variant.id === activeVariant.id}
                className={styles.variant}
                data-variant-id={variant.id}
                key={variant.id}
                onClick={() =>
                  dispatch({
                    type: 'select-variant',
                    productId: product.id,
                    variantId: variant.id,
                  })
                }
                type="button"
              >
                <span className={styles.variantSurface}>
                  {variant.thumbnailPath && (
                    <img alt="" src={assetUrl(variant.thumbnailPath)} />
                  )}
                  <span>{variant.label}</span>
                </span>
              </button>
            ))}
          </div>
        )}
        <div className={styles.purchase}>
          <QuantityStepper
            canDecrease={!isRequired && quantity > 0}
            canIncrease={
              !isRequired && quantity < getQuantityLimit(product, activeVariant)
            }
            label={quantityLabel}
            onChange={(delta) =>
              dispatch({
                type: 'change-quantity',
                variantId: activeVariant.id,
                delta,
              })
            }
            quantity={quantity}
          />
          <div aria-label="Unit price" className={styles.prices}>
            {activeVariant.compareAtCents !== undefined &&
              activeVariant.compareAtCents > activeVariant.priceCents && (
                <span className={styles.comparePrice}>
                  <span className={styles.visuallyHidden}>Original price </span>
                  {formatMoney(activeVariant.compareAtCents)}
                  {cadence}
                </span>
              )}
            <span className={styles.salePrice}>
              {activeVariant.priceCents === 0
                ? 'FREE'
                : `${formatMoney(activeVariant.priceCents)}${cadence}`}
            </span>
          </div>
        </div>
      </div>
    </article>
  )
}
