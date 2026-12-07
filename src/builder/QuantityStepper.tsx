import type { MouseEvent } from 'react'
import { assetUrl } from './ui'
import styles from './QuantityStepper.module.css'

interface QuantityStepperProps {
  label: string
  quantity: number
  canDecrease: boolean
  canIncrease: boolean
  onChange: (delta: number, event: MouseEvent<HTMLButtonElement>) => void
  appearance?: 'card' | 'review'
}

export function QuantityStepper({
  label,
  quantity,
  canDecrease,
  canIncrease,
  onChange,
  appearance = 'card',
}: QuantityStepperProps) {
  const decreaseIcon =
    appearance === 'card' && canDecrease
      ? 'card-decrease-alternate'
      : `${appearance}-decrease`

  return (
    <div
      className={styles.stepper}
      data-appearance={appearance}
      role="group"
      aria-label={`${label} quantity`}
    >
      <button
        type="button"
        aria-label={`Decrease ${label} quantity`}
        disabled={!canDecrease}
        onClick={(event) => onChange(-1, event)}
      >
        <span className={styles.surface}>
          <img src={assetUrl(`assets/icons/${decreaseIcon}.svg`)} alt="" />
        </span>
      </button>
      <span className={styles.quantity}>{quantity}</span>
      <button
        type="button"
        aria-label={`Increase ${label} quantity`}
        disabled={!canIncrease}
        onClick={(event) => onChange(1, event)}
      >
        <span className={styles.surface}>
          <img
            src={assetUrl(`assets/icons/${appearance}-increase.svg`)}
            alt=""
          />
        </span>
      </button>
    </div>
  )
}
