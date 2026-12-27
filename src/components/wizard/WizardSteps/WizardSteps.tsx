import './styles.css'
import { useWizardSteps } from './WizardSteps.logic.ts'
import type { WizardStepsProps } from './types.ts'

export function WizardSteps(props: WizardStepsProps) {
  const { listLabel, items, handleSelect } = useWizardSteps(props)

  return (
    <nav className="wizard-steps" aria-label={listLabel}>
      <ol className="wizard-steps__list">
        {items.map((item, index) => (
          <li key={item.id} className="wizard-steps__entry">
            <button
              type="button"
              className="wizard-steps__item"
              data-status={item.status}
              aria-current={item.isActive ? 'step' : undefined}
              onClick={() => handleSelect(item.id)}
            >
              <span className="wizard-steps__marker" aria-hidden="true">
                {index + 1}
              </span>
              <span className="wizard-steps__text">
                <span className="wizard-steps__label">{item.label}</span>
                <span className="wizard-steps__status">{item.statusLabel}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )
}
