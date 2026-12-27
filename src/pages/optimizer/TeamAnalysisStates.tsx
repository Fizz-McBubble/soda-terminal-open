import { SodaPlatter } from '../../components/SodaPlatter'
import { ScheduledAgentCard } from '../../features/scheduledTraining/ScheduledAgentCard'
import { scheduledAgents } from '../../features/scheduledTraining/scheduledAgents'
import { AppLoadingState } from '../../components/AppEntryState'
import { lazy, Suspense, type RefObject } from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n'
import type { CoreWarehouse } from '../../accounts/coreWarehouse'
import type { AccountPlanningDraft } from '../../accounts/types'
import { AccountRequiredState } from '../../components/ui/AccountRequiredState'
import { WorkbenchEmptyState } from '../../components/AppEntryState'
import type { useF5AccountSummary } from '../../components/f5AccountSummaryContext'
import { TeamSavedPlanList } from '../TeamLoadoutPreparation'
import type { TeamLoadoutOverviewItem } from '../teamLoadoutOverviewTypes'
import { type LastCompleteAnalysis, type TeamAnalysisSnapshot } from '../teamAnalysisSession'
import { teamAnalysisStages } from '../teamAnalysisRecovery'

const EmptyInventoryTeamReference = lazy(async () => ({
  default: (await import('./EmptyInventoryTeamReference')).EmptyInventoryTeamReference,
}))

export function TeamAnalysisReady({
  saveStatus,
  accountHydrating,
  accountSummary,
  hasRecommendableDiscs,
  hardConstraintPanel,
  remainingBoxSelector,
  onStartAnalysis,
  savedTeamPlans,
  currentSavedPlanItems,
  savedPlanWarehouse,
  onOpenPlan,
}: {
  saveStatus?: 'refreshing' | 'saved'
  accountHydrating: boolean
  accountSummary: ReturnType<typeof useF5AccountSummary>
  hasRecommendableDiscs: boolean | undefined
  hardConstraintPanel: React.ReactNode
  remainingBoxSelector: React.ReactNode
  onStartAnalysis: () => void
  savedTeamPlans: AccountPlanningDraft[] | undefined
  currentSavedPlanItems: TeamLoadoutOverviewItem[]
  savedPlanWarehouse: CoreWarehouse | undefined
  onOpenPlan: (planId: string) => void
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  if (accountHydrating)
    return <AppLoadingState title={isEn ? 'Loading active account' : '正在读取当前账户'} />
  if (!accountSummary?.accountId || accountSummary.agentCount === 0)
    return !accountSummary?.accountId ? (
      <AccountRequiredState />
    ) : (
      <WorkbenchEmptyState
        title={isEn ? 'Record your owned Agents first' : '先记录拥有的代理人'}
        description={
          isEn
            ? 'Team recommendations only use Agents marked as owned in your active account.'
            : '队伍建议只会使用当前账户中明确标记为已拥有的代理人。'
        }
        action={
          <Link className="button button--primary" to="/assets/agents">
            {isEn ? 'Go to Agent Assets' : '前往代理人录入'}
          </Link>
        }
      />
    )
  if (hasRecommendableDiscs === undefined)
    return <AppLoadingState title={isEn ? 'Checking Drive Discs' : '正在核对驱动盘'} />
  if (!hasRecommendableDiscs) {
    const warehouse =
      savedPlanWarehouse?.accountId === accountSummary.accountId ? savedPlanWarehouse : undefined
    return (
      <>
        <WorkbenchEmptyState
          title={isEn ? 'Import Drive Discs to build teams' : '导入驱动盘后搭配装备'}
          description={
            isEn
              ? 'Import S-Rank Drive Discs for this account to see which pieces each Agent can use.'
              : '为当前账户导入 S 级驱动盘，就能按队员分配装备。'
          }
          action={
            <Link className="button button--primary" to="/system/scanner">
              {isEn ? 'Go to Scan & Import' : '前往扫描与导入'}
            </Link>
          }
        />
        {warehouse ? (
          <section className="f5v-box-analysis-entry">
            {accountSummary.agentCount >= 3 && (
              <Suspense fallback={null}>
                <EmptyInventoryTeamReference warehouse={warehouse} isEn={isEn} />
              </Suspense>
            )}
            <TeamSavedPlanList
              plans={savedTeamPlans ?? []}
              publicItems={currentSavedPlanItems}
              warehouse={warehouse}
              onOpen={onOpenPlan}
            />
          </section>
        ) : null}
      </>
    )
  }

  return (
    <>
      {hardConstraintPanel}
      <section className="f5v-box-analysis-entry f5v-box-analysis-entry--ready">
        <div className="f5v-box-analysis-entry__heading">
          <div>
            <h1>
              {saveStatus
                ? isEn
                  ? 'Team Plan Saved'
                  : '队伍方案已保存'
                : isEn
                  ? 'Analyze Teams for Active Account'
                  : '分析当前账户的队伍'}
            </h1>
          </div>
          {remainingBoxSelector}
        </div>
        <div className="f5v-box-analysis-entry__content">
          <p className="f5v-box-analysis-entry__lead-copy" role={saveStatus ? 'status' : undefined}>
            {saveStatus === 'refreshing'
              ? isEn
                ? 'Updating team recommendations… You can open saved plans now.'
                : '正在更新队伍建议，可先查看已保存方案。'
              : saveStatus === 'saved'
                ? isEn
                  ? 'Open your saved plan below to export a signature-color share card, or analyze another team.'
                  : '可打开下方已保存方案生成专属色分享图，或继续分析其他队伍。'
                : isEn
                  ? 'See teams you can form. Choose a team to match Drive Discs.'
                  : '先看已有角色能组哪些队，选定队伍后再搭配驱动盘。'}
          </p>
          {saveStatus !== 'refreshing' && (
            <div className="f5v-box-analysis-entry__action-block">
              <button
                className="button button--primary f5v-box-analysis-entry__action"
                type="button"
                onClick={onStartAnalysis}
              >
                {isEn ? 'Analyze Teams' : '分析当前队伍'}
              </button>
              <SodaPlatter scene="team" />
            </div>
          )}
          {!saveStatus &&
            accountSummary.agentCount >= 2 &&
            scheduledAgents().map((agent) => (
              <ScheduledAgentCard key={agent.stableId} agent={agent} teamFirst />
            ))}
          <TeamSavedPlanList
            plans={savedTeamPlans ?? []}
            publicItems={currentSavedPlanItems}
            warehouse={savedPlanWarehouse ?? undefined}
            onOpen={onOpenPlan}
          />
        </div>
      </section>
    </>
  )
}

export function TeamAnalysisRunning({
  stage,
  waitingForNetwork,
  analysisSnapshot,
  onCancel,
}: {
  stage: number
  waitingForNetwork?: boolean
  analysisSnapshot: TeamAnalysisSnapshot | null
  onCancel: () => void
}) {
  const { locale, t } = useI18n()
  const isEn = locale === 'en'
  const stageLabel = teamAnalysisStages[stage - 1]!
  return (
    <section className="f5v-box-analysis-entry f5v-box-analysis-entry--running">
      <div className="f5v-box-analysis-entry__heading">
        <h1>{isEn ? 'Analyzing Teams' : '正在分析当前队伍'}</h1>
        <button className="button button--quiet" type="button" onClick={onCancel}>
          {isEn ? 'Cancel' : '取消分析'}
        </button>
      </div>
      <div className="f5v-box-analysis-entry__content">
        <p className="f5v-box-analysis-entry__status" role="status">
          {waitingForNetwork
            ? t('warehouse.calc.waitingForNetwork')
            : isEn
              ? 'Analyzing roster and inventory, please wait…'
              : `${stageLabel}，请稍候。`}
        </p>
        <dl className="f5v-box-analysis-entry__snapshot">
          <div>
            <dt>{isEn ? 'Active Account' : '当前账户'}</dt>
            <dd>{analysisSnapshot?.accountName ?? (isEn ? 'Loading' : '正在读取')}</dd>
          </div>
          <div>
            <dt>{isEn ? 'Owned Agents' : '已拥有代理人'}</dt>
            <dd>
              {analysisSnapshot
                ? isEn
                  ? String(analysisSnapshot.ownedAgentCount)
                  : `${analysisSnapshot.ownedAgentCount} 名`
                : isEn
                  ? 'Loading'
                  : '正在读取'}
            </dd>
          </div>
          <div>
            <dt>{isEn ? 'Drive Discs' : '驱动盘仓库'}</dt>
            <dd>
              {analysisSnapshot
                ? isEn
                  ? String(analysisSnapshot.discCount)
                  : `${analysisSnapshot.discCount} 张`
                : isEn
                  ? 'Loading'
                  : '正在读取'}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  )
}

export function TeamAnalysisUnable({
  reason,
  analysisSnapshot,
  accountSummary,
  exceptionHeadingRef,
  onResetReady,
}: {
  reason: string | undefined
  analysisSnapshot: TeamAnalysisSnapshot | null
  accountSummary: ReturnType<typeof useF5AccountSummary>
  exceptionHeadingRef: RefObject<HTMLHeadingElement | null>
  onResetReady: () => void
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const emptyWarehouse = reason === 'empty_warehouse'
  const fallbackAccount = isEn ? 'Active Account' : '当前账户'
  return (
    <section
      className="f5v-box-analysis-entry f5v-box-analysis-entry--exception f5v-box-analysis-entry--unable"
      role="status"
    >
      <h1 ref={exceptionHeadingRef} tabIndex={-1}>
        {emptyWarehouse
          ? isEn
            ? 'No usable Drive Discs in active account'
            : '当前账户还没有可用的驱动盘'
          : isEn
            ? 'No account selected'
            : '尚未选择账户'}
      </h1>
      <p>
        {emptyWarehouse ? (
          isEn ? (
            <>
              Account "{analysisSnapshot?.accountName ?? accountSummary?.name ?? fallbackAccount}"
              has no confirmed S-Rank Drive Discs. Scan or import S-Rank discs first.
            </>
          ) : (
            <>
              账户“{analysisSnapshot?.accountName ?? accountSummary?.name ?? '当前账户'}” 暂无确认的
              S 级驱动盘。请先扫描或导入 S 级驱动盘。
            </>
          )
        ) : isEn ? (
          'Select an account under My Assets → Accounts first.'
        ) : (
          '请先在“我的资产 → 账户与备份”选择账户。'
        )}
      </p>
      <div className="f5v-box-analysis-entry__button-row">
        <Link
          className="button button--primary f5v-box-analysis-entry__action"
          to={emptyWarehouse ? '/system/scanner' : '/assets/account'}
        >
          {emptyWarehouse
            ? isEn
              ? 'Go to Scan & Import'
              : '前往扫描与导入'
            : isEn
              ? 'Go to Accounts'
              : '前往账户与备份'}
        </Link>
        {emptyWarehouse ? (
          <button
            className="button button--secondary f5v-box-analysis-entry__secondary-action"
            type="button"
            onClick={onResetReady}
          >
            {isEn ? 'Re-check Account' : '重新核对账户'}
          </button>
        ) : null}
      </div>
      {emptyWarehouse ? (
        <dl className="f5v-box-analysis-entry__state-meta">
          <div>
            <dt>{isEn ? 'Active Account' : '当前账户'}</dt>
            <dd>{analysisSnapshot?.accountName ?? accountSummary?.name ?? fallbackAccount}</dd>
          </div>
          <div>
            <dt>{isEn ? 'Owned Agents' : '已拥有代理人'}</dt>
            <dd>
              {analysisSnapshot?.ownedAgentCount ?? accountSummary?.agentCount ?? 0}
              {isEn ? '' : ' 名'}
            </dd>
          </div>
          <div>
            <dt>{isEn ? 'Drive Discs' : '驱动盘'}</dt>
            <dd>{isEn ? '0' : '0 张'}</dd>
          </div>
        </dl>
      ) : null}
    </section>
  )
}

export function TeamAnalysisError({
  message,
  exceptionHeadingRef,
  onStartAnalysis,
  lastCompleteAnalysis,
  onRestoreLastComplete,
}: {
  message: string | undefined
  exceptionHeadingRef: RefObject<HTMLHeadingElement | null>
  onStartAnalysis: () => void
  lastCompleteAnalysis: LastCompleteAnalysis | null
  onRestoreLastComplete: () => void
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  return (
    <section
      className="f5v-box-analysis-entry f5v-box-analysis-entry--exception f5v-box-analysis-entry--error"
      role="alert"
    >
      <h1 ref={exceptionHeadingRef} tabIndex={-1}>
        {isEn ? 'Analysis did not finish' : '本次分析未完成'}
      </h1>
      <p>
        {message ??
          (isEn
            ? 'Unable to finish analysis right now. Please retry.'
            : '暂时无法完成分析，请重试。')}
      </p>
      <div className="f5v-box-analysis-entry__button-row">
        <button
          className="button button--primary f5v-box-analysis-entry__action"
          type="button"
          onClick={onStartAnalysis}
        >
          {isEn ? 'Analyze Again' : '重新分析当前队伍'}
        </button>
        {lastCompleteAnalysis ? (
          <button
            className="button button--secondary f5v-box-analysis-entry__secondary-action"
            type="button"
            onClick={onRestoreLastComplete}
          >
            {isEn ? 'View Last Result' : '查看上次完整结果'}
          </button>
        ) : null}
      </div>
    </section>
  )
}
