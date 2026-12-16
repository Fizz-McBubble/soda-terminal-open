import type { WarehouseMatchFeedback } from '../application/warehouseMatchFeedback'
import { useI18n } from '../i18n'
import { ExplanationPopover } from './ExplanationPopover'

export function WarehouseMatchMessage({ feedback }: { feedback: WarehouseMatchFeedback }) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  return (
    <>
      <span>{feedback.summary}</span>
      {feedback.details.length ? (
        <ExplanationPopover
          label={isEn ? 'View gaps' : '查看缺口'}
          title={isEn ? 'Warehouse Loadout Gaps' : '仓库配装缺口'}
          className="warehouse-match-explanation"
        >
          <ul>
            {feedback.details.map((detail) => (
              <li key={detail}>{detail}</li>
            ))}
          </ul>
        </ExplanationPopover>
      ) : null}
    </>
  )
}
