import { WarehouseGameMarkReview, type Scope } from './WarehouseGameMarkReview'

import { useMemo, useState } from 'react'
import { ListChecks } from 'lucide-react'
import { useI18n } from '../i18n'
import '../styles/warehouse-game-marks.css'

// A staging write can rehydrate the same warehouse in the other tab. Compare
// the ordered, plain-data rows only while a review is open. A new run or
// different filters already remount this component in WarehouseWorkbenchHeader.
function sameRows<T>(before: readonly T[], live: readonly T[]) {
  return (
    before === live ||
    (before.length === live.length &&
      before.every((row, i) => row === live[i] || JSON.stringify(row) === JSON.stringify(live[i])))
  )
}

export function WarehouseGameMarks(props: Scope) {
  const { t } = useI18n()
  const [snapshot, setSnapshot] = useState<Scope | null>(null)
  const { accountId, targetIdentity, marks, discs, analyzed, actions } = props
  const open = useMemo(
    () =>
      snapshot?.accountId === accountId &&
      snapshot.targetIdentity === targetIdentity &&
      snapshot.marks === marks &&
      sameRows(snapshot.discs, discs) &&
      sameRows(snapshot.analyzed, analyzed) &&
      sameRows(snapshot.actions, actions),
    [snapshot, accountId, targetIdentity, marks, discs, analyzed, actions],
  )
  if (snapshot && !open) setSnapshot(null)
  return (
    <>
      <button
        type="button"
        className="button button--secondary warehouse-marks-trigger"
        aria-haspopup="dialog"
        onClick={() => setSnapshot(props)}
      >
        <ListChecks size={17} aria-hidden />
        {t('warehouse.marks.title')}
      </button>
      {open && snapshot && (
        <WarehouseGameMarkReview {...snapshot} onClose={() => setSnapshot(null)} />
      )}
    </>
  )
}
