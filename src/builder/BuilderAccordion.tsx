import { useLayoutEffect, useRef } from 'react'
import type { KeyboardEvent } from 'react'
import { STEPS } from '../catalog/catalog'
import type { Step } from '../catalog/catalog'
import { useBundle } from './BundleContext'
import { ProductCard } from './ProductCard'
import { selectStepCount } from './selectors'
import { assetUrl } from './ui'
import styles from './BuilderAccordion.module.css'

const stepDetails: Record<Step, { title: string; icon: string }> = {
  cameras: { title: 'Choose your cameras', icon: 'step-cameras.svg' },
  plan: { title: 'Choose your plan', icon: 'step-plan.svg' },
  sensors: { title: 'Choose your sensors', icon: 'step-sensors.svg' },
  protection: { title: 'Add extra protection', icon: 'step-protection.svg' },
}

export function BuilderAccordion() {
  const { catalog, state, dispatch } = useBundle()
  const headers = useRef<Partial<Record<Step, HTMLButtonElement | null>>>({})
  const pendingNavigation = useRef<{ step: Step; moveFocus: boolean } | null>(
    null,
  )

  useLayoutEffect(() => {
    const navigation = pendingNavigation.current
    pendingNavigation.current = null
    if (!navigation || navigation.step !== state.openStep) return

    const header = headers.current[navigation.step]
    if (!header) return

    if (navigation.moveFocus) header.focus({ preventScroll: true })
    const { top, bottom } = header.getBoundingClientRect()
    if (top < 0 || bottom >= window.innerHeight) {
      header
        .closest('section')
        ?.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
  }, [state.openStep])

  function focusHeader(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let destination: Step
    switch (event.key) {
      case 'ArrowDown':
        destination = STEPS[(index + 1) % STEPS.length]
        break
      case 'ArrowUp':
        destination = STEPS[(index + STEPS.length - 1) % STEPS.length]
        break
      case 'Home':
        destination = STEPS[0]
        break
      case 'End':
        destination = STEPS[STEPS.length - 1]
        break
      default:
        return
    }
    event.preventDefault()
    headers.current[destination]?.focus()
  }

  return (
    <div className={styles.accordion}>
      {STEPS.map((step, index) => {
        const isOpen = state.openStep === step
        const details = stepDetails[step]
        const nextStep = STEPS[index + 1]
        const count = selectStepCount(catalog, state, step)

        return (
          <section
            className={`${styles.step} ${isOpen ? styles.open : ''}`}
            data-step={step}
            key={step}
          >
            <p className={styles.stepLabel}>Step {index + 1} of 4</p>
            <h2 className={styles.heading}>
              <button
                aria-controls={`panel-${step}`}
                aria-expanded={isOpen}
                className={styles.headerButton}
                id={`heading-${step}`}
                onClick={() => {
                  if (!isOpen) {
                    pendingNavigation.current = { step, moveFocus: false }
                  }
                  dispatch({ type: 'toggle-step', step })
                }}
                onKeyDown={(event) => focusHeader(event, index)}
                ref={(element) => {
                  headers.current[step] = element
                }}
                type="button"
              >
                <img
                  alt=""
                  className={styles.stepIcon}
                  src={assetUrl(`assets/icons/${details.icon}`)}
                />
                <span className={styles.stepTitle}>{details.title}</span>
                <span className={styles.headerDetails}>
                  <span className={styles.selectedCount}>{count} selected</span>
                  <img
                    alt=""
                    className={styles.chevron}
                    src={assetUrl(
                      `assets/icons/chevron-${isOpen ? 'up' : 'down'}.svg`,
                    )}
                  />
                </span>
              </button>
            </h2>
            <div
              aria-labelledby={`heading-${step}`}
              className={styles.panel}
              hidden={!isOpen}
              id={`panel-${step}`}
              role="region"
            >
              <div className={styles.cards}>
                {catalog.products
                  .filter((product) => product.step === step)
                  .map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
              </div>
              {nextStep && (
                <button
                  className={styles.next}
                  onClick={() => {
                    pendingNavigation.current = {
                      step: nextStep,
                      moveFocus: true,
                    }
                    dispatch({ type: 'advance-step', step })
                  }}
                  type="button"
                >
                  Next: {stepDetails[nextStep].title}
                </button>
              )}
            </div>
          </section>
        )
      })}
    </div>
  )
}
