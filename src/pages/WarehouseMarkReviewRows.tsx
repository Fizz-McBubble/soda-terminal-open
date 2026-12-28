import { useI18n } from '../i18n'
import type { DriveDisc } from '../domain/schemas'
import { VisualEntityImage } from '../components/VisualEntityImage'
import { readableSetName, statLabel } from './warehouseFactLabels'
import { displayDiscMainValue } from './publicDiscFacts'
import { formatRecordedDiscStatValue } from './discStatPresentation'
import type { useMarkReviewRows } from './useMarkReviewRows'

type ReviewRows = ReturnType<typeof useMarkReviewRows>

// Different discs can share the set, slot, level and main stat. Keep the
// recorded values visible through selection, confirmation and the receipt.
export function WarehouseMarkDiscStats({ disc }: { disc: DriveDisc }) {
  return (
    <>
      <span>
        {statLabel(disc.mainStat)} {displayDiscMainValue(disc)}
      </span>
      <span className="warehouse-marks__stats">
        {disc.subStats.map((sub) => (
          <span key={sub.stat}>
            {statLabel(sub.stat)} {formatRecordedDiscStatValue(sub.stat, sub.value)}
          </span>
        ))}
      </span>
    </>
  )
}

export function WarehouseMarkReviewRows({
  rows,
  busy,
  readOnly,
  checked,
  reviewing,
  estimated,
  kindByDiscId,
  onChange,
}: {
  rows: ReviewRows['list']
  busy: boolean
  readOnly: boolean
  checked: ReadonlySet<string>
  reviewing: boolean
  estimated?: boolean
  kindByDiscId?: ReviewRows['kindByDiscId']
  onChange: (ids: Set<string>) => void
}) {
  const { t } = useI18n()
  return rows.map(({ disc, sequence, reason, position, filter }) => {
    const name = readableSetName(disc.setId)
    const kind = kindByDiscId?.get(disc.id)
    return (
      <label
        key={disc.id}
        className="warehouse-marks__row"
        data-selected={!readOnly && !reviewing && checked.has(disc.id)}
        data-seen={!readOnly && reviewing && checked.has(disc.id)}
      >
        {!readOnly && !reason && (
          <input
            type="checkbox"
            checked={checked.has(disc.id)}
            disabled={busy}
            onChange={(event) => {
              const copy = new Set(checked)
              if (event.target.checked) copy.add(disc.id)
              else copy.delete(disc.id)
              onChange(copy)
            }}
          />
        )}
        <VisualEntityImage
          className="warehouse-marks__icon"
          entityId={disc.setId}
          entityType="drive_disc_set"
          name={name}
          slotId="drive-disc-set.icon"
          consumer="warehouse.action-list"
        />
        <span className="warehouse-marks__details">
          {sequence && (
            <span className="warehouse-marks__location">
              <b>
                {t(estimated ? 'warehouse.marks.estimatedLocation' : 'warehouse.marks.location', {
                  index: sequence,
                })}
              </b>
              {position && <span>{t('warehouse.marks.position', position)}</span>}
            </span>
          )}
          <strong>
            {t('warehouse.marks.slot', { set: name, slot: disc.slot })} · +{disc.level}
            {kind && (
              <span className="warehouse-marks__kind" data-kind={kind}>
                {t(kind === 'embryo' ? 'warehouse.marks.kindEmbryo' : 'warehouse.marks.kindKeep')}
              </span>
            )}
          </strong>
          <WarehouseMarkDiscStats disc={disc} />
          {filter && !!filter.stats.length && (
            <b>
              {t('warehouse.marks.subfilter', {
                names: filter.stats.map((s) => statLabel(s)).join(' · '),
                count: filter.stats.length,
              })}
            </b>
          )}
          {filter && filter.count > 1 && (
            <em>{t('warehouse.marks.shared', { total: filter.count })}</em>
          )}
          {reason && (
            <em>
              {t(
                (
                  {
                    duplicate: 'warehouse.marks.duplicate',
                    review: 'warehouse.marks.review',
                    missing: 'warehouse.marks.missing',
                  } as const
                )[reason],
              )}
            </em>
          )}
        </span>
      </label>
    )
  })
}
