import type { SavedLuminizeReplay32 } from '../application/savedLuminizeReplay32'
import { panelAdviceEnglish } from '../i18n/panelAdvice'
import { useI18n } from '../i18n'

export function SavedEquipmentNote({
  note,
  settlement,
}: {
  note?: string
  settlement?: SavedLuminizeReplay32
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const text = note?.trim()
  const result =
    settlement?.status === 'declared_arithmetic'
      ? isEn
        ? `Single Luminize ${settlement.totalDamage!.toLocaleString('en-US', { maximumFractionDigits: 2 })} (non-CRIT, under saved conditions)`
        : `单次辉映 ${settlement.totalDamage!.toLocaleString('zh-CN', { maximumFractionDigits: 2 })}（非暴击，按已保存条件结算）`
      : settlement?.status === 'stale'
        ? isEn
          ? 'Luminize calculation basis changed; the saved snapshot is preserved.'
          : '辉映结算依据已变化，历史快照仍保留。'
        : undefined
  if (!text && !result) return null
  return (
    <p
      className="team-execution__evidence"
      role={result ? 'status' : undefined}
      title={settlement?.boundary}
    >
      {text
        ? isEn
          ? `Saved loadout note: ${panelAdviceEnglish(text)}`
          : `保存时的配装说明：${text}`
        : ''}
      {text && result ? (isEn ? '; ' : '；') : ''}
      {result}
    </p>
  )
}
