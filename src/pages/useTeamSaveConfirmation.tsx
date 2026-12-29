import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'
import { useEffect, useRef, useState } from 'react'
import { listAccountPlanningDrafts, getAccountPlanningDraft } from '../accounts/planningDraftReads'
import type { AccountPlanningDraft } from '../accounts/types'
import type { SodaDatabase } from '../db/database'
import { sameSavedTeam } from '../accounts/savedTeamRatingPlayIdentity'
import { PlanningDialog } from './TeamSolverWorkspaceParts'
import { savedPlanDisplayName } from '../application/savedPlanDisplayName'
import { usePageOperationScope } from '../components/usePageOperationScope'
import { useI18n } from '../i18n'
import { getAgentName } from '../i18n/localizedRosterNames'
import { savedTeamDiscChanges, type TeamDiscProposal } from './savedTeamDiscChanges'
import { teamDiscChangeLabel } from './teamDiscChangeLabel'

export { sameSavedTeam } from '../accounts/savedTeamRatingPlayIdentity'

export async function verifyTeamSaveChoice(
  db: SodaDatabase,
  accountId: string,
  memberIds: readonly string[],
  approved: AccountPlanningDraft | undefined,
) {
  if (approved) {
    const current = await getAccountPlanningDraft(accountId, approved.id, db)
    if (
      approved.accountId !== accountId ||
      !current ||
      current.revision !== approved.revision ||
      !sameSavedTeam(
        current,
        memberIds,
        approved.solutionContext?.ratedTeamPlayId,
        approved.solutionContext?.developmentTeamDirection,
      )
    )
      throw new Error('已保存方案发生变化，请重新保存并确认。')
  }
}

export function useTeamSaveConfirmation() {
  const copy = useSecondarySurfaceCopy()
  const { t, locale } = useI18n()
  const [target, setTarget] = useState<{
    plan: AccountPlanningDraft
    changes: ReturnType<typeof savedTeamDiscChanges>
  } | null>(null)
  const resolve = useRef<((value: AccountPlanningDraft | null) => void) | null>(null)
  const capturePageScope = usePageOperationScope('team-save-confirmation')
  useEffect(
    () => () => {
      resolve.current?.(null)
    },
    [],
  )
  const finish = (approved: boolean) => {
    resolve.current?.(approved && target ? target.plan : null)
    resolve.current = null
    setTarget(null)
  }
  const request = async (
    accountId: string,
    memberIds: readonly string[],
    preferredId?: string,
    playId?: string | null,
    direction?: { agentId: string; directionId: string },
    proposal?: TeamDiscProposal,
  ) => {
    const isCurrentPage = capturePageScope()
    const matches = (await listAccountPlanningDrafts(accountId)).filter((plan) =>
      sameSavedTeam(plan, memberIds, playId, direction),
    )
    if (!isCurrentPage()) return null
    const existing = matches.find((plan) => plan.id === preferredId) ?? matches.at(-1)
    if (!existing) return undefined
    setTarget({ plan: existing, changes: savedTeamDiscChanges(existing, proposal) })
    return new Promise<AccountPlanningDraft | null>((done) => {
      resolve.current = done
    })
  }
  const dialog = target ? (
    <PlanningDialog
      title={copy('覆盖已保存队伍？')}
      description={copy('已有“{0}”，是否用当前配装覆盖？', [savedPlanDisplayName(target.plan)])}
      onCancel={() => finish(false)}
    >
      <p>
        {target.changes === null
          ? t('teamExec.savedUnavailable')
          : target.changes.length
            ? t('teamExec.savedChanges', {
                changes: target.changes
                  .map(({ agentId, slots }) =>
                    [getAgentName(agentId), teamDiscChangeLabel(slots, { locale, t })].join(
                      locale === 'en' ? ' – ' : ' ',
                    ),
                  )
                  .join(' · '),
              })
            : t('teamExec.savedUnchanged')}
      </p>
      <div className="button-row">
        <button
          type="button"
          className="button button--secondary"
          autoFocus
          onClick={() => finish(false)}
        >
          {copy('取消')}
        </button>
        <button
          type="button"
          className="button button--primary primary-action"
          onClick={() => finish(true)}
        >
          {copy('覆盖保存')}
        </button>
      </div>
    </PlanningDialog>
  ) : null
  return { request, dialog }
}
