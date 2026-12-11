import { ExplanationPopover } from '../../components/ExplanationPopover'
import { playerConditionLines } from '../../application/playerDecisionPresentation'
import { useEntityLocalization, useI18n } from '../../i18n'
import { DevelopmentDirectionAction } from './DevelopmentDirectionAction'
import { workbenchPanelConditionPresentation } from './workbenchPanelConditions'
import type { GoldenWorkbenchData } from './types'

type DiscGuide = GoldenWorkbenchData['graduation']['discs']
const purposes = {
  transition: '过渡',
  personal_damage: '自身输出',
  anomaly_support: '异常支援',
  short_fight: '短战斗',
  secondary: '备选',
} as const
const purposesEn = {
  transition: 'Transition',
  personal_damage: 'Personal DMG',
  anomaly_support: 'Anomaly Support',
  short_fight: 'Short Fight',
  secondary: 'Alternative',
} as const

/** Conditional choices stay beside their slot, outside common eligibility. */
export function DevelopmentDiscMainStats({
  mainStats,
  alternatives,
  groupKey,
  onSelectDirection,
}: {
  mainStats: DiscGuide['mainStats']
  alternatives: NonNullable<DiscGuide['mainStatAlternatives']>
  groupKey: string | undefined
  onSelectDirection?: (directionId: string) => void | Promise<void>
}) {
  const { locale, t } = useI18n()
  const { displayStatLabel } = useEntityLocalization()
  const formatSlot = (slot: string) => {
    if (locale === 'zh-CN') return slot
    const match = slot.match(/(\d+)/)
    return match ? `Slot ${match[1]}` : slot
  }
  return (
    <dl className="loadout-main-stat-priority" aria-label={t('dev.discGuide.mainStatsAria')}>
      {mainStats.map((stat) => {
        const choices = alternatives.filter((entry) => `${entry.slot}号位` === stat.slot)
        const displaySlot = formatSlot(stat.slot)
        return (
          <div key={stat.slot}>
            <dt>{displaySlot}</dt>
            <dd>
              {stat.value.split(/\s*\/\s*/).map((value, index) => (
                <span className="disc-guide__main-stat" key={value}>
                  {index > 0 ? ' / ' : ''}
                  {displayStatLabel(value)}
                </span>
              ))}
            </dd>
            {choices.length ? (
              <ExplanationPopover
                key={`${groupKey}-${stat.slot}`}
                label={t('dev.discGuide.conditionLabel')}
                triggerAriaLabel={t('dev.discGuide.conditionTriggerAria', { slot: displaySlot })}
                title={t('dev.discGuide.conditionTitle', { slot: displaySlot })}
              >
                {choices.map((alternative) => (
                  <section key={alternative.sourceId} data-main-stat-source={alternative.sourceId}>
                    <strong>
                      {alternative.stats.map((s) => displayStatLabel(s)).join(' / ')}
                      {alternative.purpose === 'secondary'
                        ? ''
                        : ` · ${(locale === 'en' ? purposesEn : purposes)[alternative.purpose]}`}
                    </strong>
                    <p>
                      {
                        playerConditionLines(
                          workbenchPanelConditionPresentation([alternative.condition]),
                        )[0]?.text
                      }
                    </p>
                    {alternative.directionId && onSelectDirection ? (
                      <DevelopmentDirectionAction
                        key={alternative.directionId}
                        directionId={alternative.directionId}
                        onSelect={onSelectDirection}
                      />
                    ) : null}
                  </section>
                ))}
              </ExplanationPopover>
            ) : null}
          </div>
        )
      })}
    </dl>
  )
}
