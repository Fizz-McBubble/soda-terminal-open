import { activeReleaseSourceIdentities } from '../../gameDataPacks/active/currentReleaseIdentities'
import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import {
  slot4MainStatKeys,
  slot5MainStatKeys,
  slot6MainStatKeys,
  type CustomMainStats,
} from '../../accounts/developmentComparisonParametersSchema'
import { resolveAgentElement } from '../../application/agentElementAtmosphere'
import { resolveSpecialAttributePanelMapping } from '../../application/publicAssetIdentityLabels'
import { useAppLocale } from '../../i18n/useAppLocale'
import { statLabel } from '../../pages/warehouseFactLabels'

const slotConfigs = [
  { slot: '4' as const, keys: slot4MainStatKeys },
  { slot: '5' as const, keys: slot5MainStatKeys },
  { slot: '6' as const, keys: slot6MainStatKeys },
]

const elementToSlot5Stat: Readonly<Record<string, string>> = {
  physical: 'physical_dmg',
  fire: 'fire_dmg',
  ice: 'ice_dmg',
  electric: 'electric_dmg',
  wind: 'wind_dmg',
  ether: 'ether_dmg',
}

const slot5UniversalKeys: ReadonlyArray<string> = [
  'atk_percent',
  'pen_ratio',
  'hp_percent',
  'def_percent',
]

function splitSlot5Keys(agentId: string | undefined, chosen: readonly string[]) {
  const rawElement =
    resolveAgentElement(agentId) ??
    activeReleaseSourceIdentities.find(
      (row) =>
        row.domain === 'agent' && row.stableId === agentId && row.releaseState === 'scheduled',
    )?.attribute
  if (!rawElement) {
    return {
      primary: [...slot5MainStatKeys] as string[],
      secondary: [] as string[],
      matchingElementStat: undefined as string | undefined,
    }
  }
  const effectiveElement =
    resolveSpecialAttributePanelMapping(rawElement)?.parentElement ?? rawElement
  const matchingElementStat = elementToSlot5Stat[effectiveElement]
  const primarySet = new Set<string>([
    ...(matchingElementStat ? [matchingElementStat] : []),
    ...slot5UniversalKeys,
  ])
  const primary: string[] = [
    ...(matchingElementStat ? [matchingElementStat] : []),
    ...slot5UniversalKeys,
  ]
  const secondary: string[] = []
  for (const key of slot5MainStatKeys) {
    if (primarySet.has(key)) continue
    if (chosen.includes(key)) primary.push(key)
    else secondary.push(key)
  }
  return { primary, secondary, matchingElementStat }
}

function normalizeMainStats(next: CustomMainStats): CustomMainStats | undefined {
  const out: CustomMainStats = {}
  if (next['4']?.length) out['4'] = [...next['4']]
  if (next['5']?.length) out['5'] = [...next['5']]
  if (next['6']?.length) out['6'] = [...next['6']]
  return out['4'] || out['5'] || out['6'] ? out : undefined
}

export function WarehouseFitMainStats({
  value,
  change,
  agentId,
}: {
  value?: CustomMainStats
  change: (next?: CustomMainStats) => void
  agentId?: string
}) {
  const en = useAppLocale() === 'en'
  const [showOtherElements, setShowOtherElements] = useState(false)
  const activeSlots = slotConfigs.filter(({ slot }) => value?.[slot]?.length).map((s) => s.slot)
  function toggleStat(slot: '4' | '5' | '6', stat: string) {
    const current = (value?.[slot] ?? []) as string[]
    const nextList = current.includes(stat)
      ? current.filter((item) => item !== stat)
      : [...current, stat]
    const next: CustomMainStats = {
      ...(value ?? {}),
      [slot]: nextList.length ? nextList : undefined,
    }
    change(normalizeMainStats(next))
  }

  return (
    <div className="disc-main-stats__content" lang={en ? 'en' : 'zh-CN'}>
      <div className="disc-set-picker__head">
        <span className="disc-main-stats__hint">
          {en
            ? 'Either choice works, e.g. CRIT Rate or CRIT DMG. Leave a slot empty for recommendations.'
            : '同一号位满足一项即可，例如暴击率或暴击伤害。留空沿用推荐。'}
        </span>
        <button
          type="button"
          className="disc-set-picker__auto"
          disabled={!activeSlots.length}
          onClick={() => change(undefined)}
        >
          {en ? 'Reset default' : '恢复默认'}
        </button>
      </div>
      {slotConfigs.map(({ slot, keys }) => {
        const chosen = (value?.[slot] ?? []) as string[]
        const slot5 = slot === '5' ? splitSlot5Keys(agentId, chosen) : null
        const visibleKeys = slot5 ? slot5.primary : (keys as readonly string[])
        const secondaryKeys = slot5 ? slot5.secondary : []
        return (
          <div
            key={slot}
            className="disc-main-stats__row"
            role="group"
            aria-label={en ? `Slot ${slot} main stats` : `${slot}号位主词条`}
          >
            <div className="disc-main-stats__slot-head">
              <strong>{en ? `Slot ${slot}` : `${slot} 号位`}</strong>
              <span>
                {chosen.length
                  ? en
                    ? `${chosen.length} selected`
                    : `已选 ${chosen.length} 项`
                  : en
                    ? 'Default'
                    : '默认'}
              </span>
            </div>
            <div className="disc-main-stats__pills">
              {visibleKeys.map((key) => {
                const active = chosen.includes(key)
                const isAgentElement = slot5?.matchingElementStat === key
                return (
                  <button
                    key={key}
                    type="button"
                    className={isAgentElement ? 'is-agent-element' : undefined}
                    aria-pressed={active}
                    onClick={() => toggleStat(slot, key)}
                  >
                    {statLabel(key)}
                  </button>
                )
              })}
            </div>
            {secondaryKeys.length > 0 && (
              <div className="disc-main-stats__other">
                <button
                  type="button"
                  className="disc-main-stats__other-toggle"
                  aria-expanded={showOtherElements}
                  onClick={() => setShowOtherElements((prev) => !prev)}
                >
                  {showOtherElements ? (
                    <ChevronDown size={13} aria-hidden="true" />
                  ) : (
                    <ChevronRight size={13} aria-hidden="true" />
                  )}
                  {en
                    ? `Other elemental DMG (${secondaryKeys.length})`
                    : `其他属性伤（${secondaryKeys.length}）`}
                </button>
                {showOtherElements && (
                  <div className="disc-main-stats__pills">
                    {secondaryKeys.map((key) => {
                      const active = chosen.includes(key)
                      return (
                        <button
                          key={key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleStat(slot, key)}
                        >
                          {statLabel(key)}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
