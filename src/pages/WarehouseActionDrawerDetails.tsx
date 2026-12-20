import { generatedBuildName } from '../i18n/generatedBuildName'
import { getAgentName as sourceAgentName } from '../application/publicRosterNames'
import { Link, useInRouterContext } from 'react-router-dom'
import type { DriveDisc } from '../domain/schemas'
import { useI18n } from '../i18n'
import { displayDiscMainValue } from './publicDiscFacts'
import { formatRecordedDiscSubStat } from './discStatPresentation'
import { readableAgentName, readableSetName, statLabel } from './warehouseFactLabels'
import { ExplanationPopover } from '../components/ExplanationPopover'
import type { SavedUsageReference } from './WarehouseActionDrawerDetails.helpers'

export function DiscAttributeComparison({
  original,
  candidate,
}: {
  original: DriveDisc
  candidate: DriveDisc
}) {
  const { t } = useI18n()
  const substatKeys = [
    ...new Set([
      ...original.subStats.map((item) => item.stat),
      ...candidate.subStats.map((item) => item.stat),
    ]),
  ]
  const substatValue = (disc: DriveDisc, stat: (typeof substatKeys)[number]) => {
    const value = disc.subStats.find((item) => item.stat === stat)
    return value ? formatRecordedDiscSubStat(value.stat, value.value, value.upgrades) : '—'
  }
  return (
    <div
      className="warehouse-disc-comparison"
      role="region"
      aria-label={t('warehouse.compare.regionAria')}
    >
      <h4>{t('warehouse.compare.heading')}</h4>
      <div className="warehouse-disc-comparison__grid" role="table">
        <div className="warehouse-disc-comparison__row warehouse-disc-comparison__head" role="row">
          <span role="columnheader">{t('warehouse.compare.colAttr')}</span>
          <strong role="columnheader">{t('warehouse.compare.colOriginal')}</strong>
          <strong role="columnheader">{t('warehouse.compare.colCandidate')}</strong>
        </div>
        <ComparisonRow
          label={t('warehouse.compare.rowIdentity')}
          original={`${readableSetName(original.setId)} · ${t('assets.card.slotFull', { slot: original.slot })} · +${original.level}`}
          candidate={`${readableSetName(candidate.setId)} · ${t('assets.card.slotFull', { slot: candidate.slot })} · +${candidate.level}`}
        />
        <ComparisonRow
          label={t('warehouse.drawer.mainStat')}
          original={`${statLabel(original.mainStat)} ${displayDiscMainValue(original)}`}
          candidate={`${statLabel(candidate.mainStat)} ${displayDiscMainValue(candidate)}`}
        />
        {substatKeys.map((stat) => (
          <ComparisonRow
            key={stat}
            label={statLabel(stat)}
            original={substatValue(original, stat)}
            candidate={substatValue(candidate, stat)}
          />
        ))}
      </div>
    </div>
  )
}

function ComparisonRow({
  label,
  original,
  candidate,
}: {
  label: string
  original: string
  candidate: string
}) {
  const { t } = useI18n()
  const incomplete = original === '—' || candidate === '—'
  const change =
    original === '—' && candidate === '—'
      ? t('warehouse.compare.bothMissing')
      : incomplete
        ? t('warehouse.compare.oneMissing')
        : original !== candidate
          ? t('warehouse.compare.changed')
          : null
  return (
    <div
      className="warehouse-disc-comparison__row"
      role="row"
      data-comparison-change={change ? (incomplete ? 'incomplete' : 'changed') : undefined}
    >
      <span role="rowheader">
        {label}
        {change ? <small>{change}</small> : null}
      </span>
      <span role="cell">{original}</span>
      <span role="cell">{candidate}</span>
    </div>
  )
}

export function WarehouseSavedUsagePopover({ references }: { references: SavedUsageReference[] }) {
  const { locale, t } = useI18n()
  const routed = useInRouterContext()
  if (references.length === 0) return null
  const separator = locale === 'en' ? ', ' : '、'
  const priorityLabel = (tier: string) => {
    if (tier === 'ready_now') return t('warehouse.compare.priorityReady')
    if (tier === 'short_upgrade') return t('warehouse.compare.priorityShort')
    if (tier === 'strategic_build') return t('warehouse.compare.priorityStrategic')
    return t('warehouse.compare.priorityPending')
  }
  return (
    <ExplanationPopover label={t('warehouse.drawer.savedUsesLabel', { count: references.length })}>
    <ul>
      {references.map(({ plan, team }) => {
        const members = plan.memberIds ?? team?.memberIds
        const name =
          locale === 'en' &&
          members &&
          generatedBuildName(
            plan.name,
            members.map((id) => [sourceAgentName(id), readableAgentName(id)]),
          )
            ? 'Saved Loadout'
            : displayedSavedLoadoutName(plan.name, locale)
        const authority = team?.decisionAuthority
        return (
          <li key={plan.id}>
            <strong>
              {routed ? (
                <Link to={`/loadouts/plans/${encodeURIComponent(plan.id)}`}>{name}</Link>
              ) : (
                name
              )}
            </strong>
            {plan.active
              ? t('warehouse.compare.activePlan')
              : !name.includes('已保存配装') && !name.includes('Saved Loadout')
                ? t('warehouse.compare.savedLoadout')
                : ''}
            {members?.length ? ` · ${members.map(readableAgentName).join(separator)}` : ''}
            {authority ? ` · ${priorityLabel(authority.cultivationPriority)}` : ''}
          </li>
        )
      })}
    </ul>
    </ExplanationPopover>
  )
}

function displayedSavedLoadoutName(name: string, locale: 'zh-CN' | 'en') {
  return name.replace(
    /方案\s*B(?=$|[\s·（(：:—-])/giu,
    locale === 'en' ? 'Saved Loadout' : '已保存配装',
  )
}
