import { BuilderAccordion } from './BuilderAccordion'
import { ReviewPanel } from './ReviewPanel'
import styles from './BuilderScreen.module.css'

export function BuilderScreen() {
  return (
    <main className={styles.screen}>
      <h1 className={styles.title}>Let’s get started!</h1>
      <div className={styles.layout}>
        <BuilderAccordion />
        <ReviewPanel />
      </div>
    </main>
  )
}
