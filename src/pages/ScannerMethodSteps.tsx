import { Check } from 'lucide-react'
import { useI18n } from '../i18n'
import './scanner-method-steps.css'

export function ScannerMethodSteps({
  method,
  currentStep,
}: {
  method: '扫描' | '读取'
  currentStep: number
}) {
  const { t } = useI18n()
  const methodLabel = method === '扫描' ? t('scanner.steps.scan') : t('scanner.steps.read')
  return (
    <ol
      className="scanner-method-steps"
      aria-label={t('scanner.steps.aria', { method: methodLabel })}
    >
      {[t('scanner.steps.prepare'), methodLabel, t('scanner.steps.import')].map((label, index) => {
        const complete = index < currentStep
        const current = index === currentStep
        return (
          <li
            key={label}
            className={complete ? 'is-complete' : current ? 'is-current' : undefined}
            aria-current={current ? 'step' : undefined}
          >
            <span className="scanner-method-steps__number" aria-hidden="true">
              {complete ? <Check size={12} /> : index + 1}
            </span>
            <span>{label}</span>
          </li>
        )
      })}
    </ol>
  )
}
