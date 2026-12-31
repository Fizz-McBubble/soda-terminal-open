import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'
import type { TeamExecutionAttributeRow } from './teamExecutionAttributePanel'
import { getStatKeysForAttributeKeyOrLabel, isRowMatched } from './teamLoadoutAttributeLinkage'
import { resolveDisplayStatLabel, useI18n } from '../i18n'
import './team-loadout-team-view-foundation.css'

/** The same values and column semantics serve the summary and its local popover. */
export function TeamExecutionAttributeTable({
  rows,
  label,
  accountLabel,
  proposedLabel,
  hasFinalPanel,
  showAccount = true,
  matchedKeys,
  selectedKey,
  matchedSlots,
  onSelectRow,
  onDeselect,
}: {
  rows: readonly TeamExecutionAttributeRow[]
  label: string
  accountLabel: string
  proposedLabel: string
  hasFinalPanel: boolean
  showAccount?: boolean
  matchedKeys?: ReadonlySet<string>
  selectedKey?: string | null
  matchedSlots?: readonly number[]
  onSelectRow?: (keyOrLabel: string) => void
  onDeselect?: () => void
}) {
  const copy = useSecondarySurfaceCopy()
  const { locale, t } = useI18n()
  const matchLabel =
    selectedKey && matchedSlots
      ? matchedSlots.length
        ? t('teamExec.matchSlots', { slots: matchedSlots.join(locale === 'en' ? ', ' : '、') })
        : t('teamExec.noMatchSlots')
      : ''
  return (
    <>
      <div
        className={`team-execution__attribute-table values-only${showAccount ? '' : ' without-account'}`}
        role="table"
        aria-label={label}
      >
        <div className="team-execution__attribute-row is-heading" role="row">
          <span role="columnheader">{t('teamExec.colStat')}</span>
          {showAccount ? <span role="columnheader">{accountLabel}</span> : null}
          <span role="columnheader">{proposedLabel}</span>
        </div>
        {rows.map((row) => {
          const isMatched = Boolean(matchedKeys && isRowMatched(row, matchedKeys))
          const isSelected = Boolean(
            selectedKey && (row.key === selectedKey || row.label === selectedKey),
          )
          const rowKey = row.key ?? row.label
          const rowLabel =
            locale === 'en' ? resolveDisplayStatLabel(row.label, { locale }) : row.label
          const isInteractive = Boolean(
            onSelectRow && getStatKeysForAttributeKeyOrLabel(rowKey).length,
          )
          return (
            <div
              className={`team-execution__attribute-row${row.isPriority ? ' is-priority' : ''}${
                row.isBelowTarget ? ' is-below-target' : ''
              }${isMatched ? ' is-matched' : ''}${isSelected ? ' is-selected' : ''}${
                isInteractive ? ' is-interactive' : ''
              }`}
              key={rowKey}
              role="row"
              data-attribute-key={rowKey}
              data-matched={isMatched ? 'true' : undefined}
              data-selected={isSelected ? 'true' : undefined}
            >
              <strong role="cell" className="team-execution__attribute-label">
                {isInteractive ? (
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    className="team-execution__attribute-choice"
                    onClick={() => onSelectRow?.(rowKey)}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') {
                        event.stopPropagation()
                        onDeselect?.()
                      }
                    }}
                  >
                    {rowLabel}
                  </button>
                ) : (
                  rowLabel
                )}
                {isSelected && matchLabel && (
                  <small
                    className="team-execution__matched-slots"
                    data-empty={matchedSlots?.length === 0 || undefined}
                    aria-hidden="true"
                  >
                    {matchLabel}
                  </small>
                )}
                {row.targetInline && (
                  <small className="team-execution__attribute-target">
                    {['', copy('参考'), ' '].join('')}
                    {row.targetInline}
                  </small>
                )}
              </strong>
              {showAccount ? (
                <span role="cell">
                  {row.outOfCombatStatus === 'missing' ? '—' : row.outOfCombat}
                </span>
              ) : null}
              <span
                role="cell"
                className="team-execution__attribute-proposed"
                data-changed={
                  (showAccount &&
                    hasFinalPanel &&
                    row.outOfCombatStatus === 'exact' &&
                    row.currentStatus === 'exact' &&
                    row.outOfCombat !== row.current) ||
                  undefined
                }
              >
                {hasFinalPanel
                  ? row.currentStatus === 'missing'
                    ? '—'
                    : row.current
                  : row.contribution === '无可证副词条'
                    ? '—'
                    : row.contribution}
              </span>
            </div>
          )
        })}
      </div>
      {onSelectRow && (
        <span className="sr-only" role="status">
          {matchLabel}
        </span>
      )}
    </>
  )
}
