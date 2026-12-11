import type { ComponentProps } from 'react'
import { useI18n } from '../i18n'
import { PlayerConfirmableBangbooSelector } from './PlayerConfirmableBangbooSelector'
import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'

/** Recovery and player-confirmed Bangboo controls for an unavailable exact fit. */
export function TeamPlanRecoveryStatus({
  readOnly,
  fitStatus,
  fitFailure,
  canRecoverTargetFit,
  targetCandidateId,
  bangbooUnavailable,
  needsBangbooChoice,
  memberIds,
  options,
  onConfirm,
  onRetry,
}: {
  readOnly: boolean
  fitStatus: 'idle' | 'running' | 'error'
  fitFailure?: string | null
  canRecoverTargetFit: boolean
  targetCandidateId: string | null
  bangbooUnavailable: boolean
  needsBangbooChoice: boolean
  memberIds: ComponentProps<typeof PlayerConfirmableBangbooSelector>['memberIds']
  options: ComponentProps<typeof PlayerConfirmableBangbooSelector>['options']
  onConfirm: ComponentProps<typeof PlayerConfirmableBangbooSelector>['onConfirm']
  onRetry: () => void
}) {
  const { t } = useI18n()
  const copy = useSecondarySurfaceCopy()
  return (
    <section className="panel status-card" aria-label={t('teamRecovery.aria')}>
      <h2>
        {readOnly
          ? t('teamRecovery.titleReadOnly')
          : fitStatus === 'error'
            ? t('teamRecovery.titleError')
            : canRecoverTargetFit
              ? t('teamRecovery.titleRunning')
              : !targetCandidateId
                ? t('teamRecovery.titleNoCandidate')
                : bangbooUnavailable
                  ? t('teamRecovery.titleNoBangboo')
                  : needsBangbooChoice
                    ? t('teamRecovery.titleNeedBangboo')
                    : t('teamRecovery.titleUnavailable')}
      </h2>
      <p role={fitStatus === 'error' && !readOnly ? 'alert' : undefined}>
        {readOnly
          ? t('teamRecovery.descReadOnly')
          : fitStatus === 'error'
            ? fitFailure
              ? copy(fitFailure)
              : t('teamRecovery.descError')
            : canRecoverTargetFit
              ? t('teamRecovery.descRunning')
              : !targetCandidateId
                ? t('teamRecovery.descNoCandidate')
                : bangbooUnavailable
                  ? t('teamRecovery.descNoBangboo')
                  : needsBangbooChoice
                    ? t('teamRecovery.descNeedBangboo')
                    : t('teamRecovery.descReadOnly')}
      </p>
      {needsBangbooChoice && !readOnly ? (
        <PlayerConfirmableBangbooSelector
          memberIds={memberIds}
          options={options}
          pending={fitStatus === 'running' || readOnly}
          onConfirm={onConfirm}
        />
      ) : null}
      {canRecoverTargetFit && fitStatus === 'error' ? (
        <button className="button button--secondary" type="button" onClick={onRetry}>
          {t('teamRecovery.retry')}
        </button>
      ) : null}
    </section>
  )
}
