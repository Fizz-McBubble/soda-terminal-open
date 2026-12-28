import { useI18n } from '../i18n'
import type { MarkRow, MarkScope } from './warehouseGameMarkModel'
import type { loadMarkReview } from './warehouseMarkScan'
import { markSkipParts } from './useMarkReviewRows'

const positionMessages = {
  noScan: 'warehouse.marks.needOrder',
  incomplete: 'warehouse.marks.needGrid',
  mismatch: 'warehouse.marks.mismatch',
  scan: 'warehouse.marks.scanReady',
  calibrated: 'warehouse.marks.calibratedReady',
  estimated: 'warehouse.marks.estimateReady',
} as const

export function WarehouseMarkReadiness({
  review,
  marks,
  removed,
  skipParts,
  skipped,
}: {
  review?: Awaited<ReturnType<typeof loadMarkReview>>
  marks: MarkScope['marks'] | null
  removed?: MarkRow[]
  skipParts: string[]
  skipped: number
}) {
  const { t, locale } = useI18n()
  const removedParts = removed?.length ? markSkipParts(removed, locale) : []
  const duplicateNotice = removed?.length === skipped && removedParts.join() === skipParts.join()
  return (
    <>
      {review && <strong>{t(positionMessages[review.positionSource])}</strong>}
      {review?.manual ? (
        review.positionSource !== 'mismatch' && <p>{t('warehouse.marks.returnAfterScan')}</p>
      ) : removed ? (
        <p>{t('warehouse.marks.refreshed')}</p>
      ) : (
        marks !== null && <p>{t(marks ? 'warehouse.marks.readOnly' : 'warehouse.marks.intro')}</p>
      )}
      {!!removedParts.length && (
        <p>{t('warehouse.marks.removed', { reasons: removedParts.join(' · ') })}</p>
      )}
      {review?.layout && <p>{t('warehouse.marks.layout', review.layout)}</p>}
      {review?.pairedLayout && <p>{t('warehouse.marks.pairedLayout', review.pairedLayout)}</p>}
      {review?.quickLayout && <p>{t('warehouse.marks.quickLayout', review.quickLayout)}</p>}
      {!duplicateNotice && skipParts.length > 0 && (
        <p>
          {locale === 'en'
            ? `Skipped ${skipped} (${skipParts.join(' · ')})`
            : `跳过 ${skipped} 张（${skipParts.join(' · ')}）`}
        </p>
      )}
    </>
  )
}
