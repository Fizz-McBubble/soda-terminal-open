import { Database, RefreshCw, ScanLine, ShieldCheck, Sparkles, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { supportsPotentialImage } from '../assault/agentCapabilities'
import { hasRecordedCurrentWEngine } from './dashboardCurrentWEngine'
import type { useAccountDecisionWorld } from '../application/accountDecisionWorld'
import { inspectSkillInvestments } from '../decision/accountSkillInvestmentSummary'
import { translate, type AppLocale, type MessageKey } from '../i18n'

export type PendingStagingRead =
  | { status: 'ready'; accountId: string | null; count: number }
  | { status: 'error'; accountId: string; message: string }

type DecisionWorld = ReturnType<typeof useAccountDecisionWorld>
type LiveInput = NonNullable<DecisionWorld['liveInput']>
type Warehouse = LiveInput['warehouse']

export interface DashboardHomeData {
  account: Warehouse['account'] | null
  roster: Warehouse['roster'] | null
  discs: Warehouse['discs']
  drafts: LiveInput['drafts']
}

export type DashboardAgent = NonNullable<NonNullable<DashboardHomeData['roster']>['agents']>[number]
export type DashboardDraft = DashboardHomeData['drafts'][number]

export interface DashboardNextAction {
  eyebrow: string
  title: string
  description: string
  label: string
  path: string
  icon: LucideIcon
}

export interface DashboardJourneyStep {
  label: string
  description: string
  path: string
  icon: LucideIcon
  ready: boolean
  state: 'recovery' | 'current' | 'ready' | 'upcoming'
}

const sharedActionEnOverrides: Readonly<
  Record<string, { title?: string; label?: string; description?: string }>
> = {
  更新配装建议: {
    title: 'Refresh Loadout Advice',
    label: 'Team Loadouts',
    description: 'Re-run optimization with your latest Agents and Drive Discs.',
  },
  继续完成当前方案: {
    title: 'Continue Current Plan',
    label: 'Team Loadouts',
    description: 'Resume your saved squad plan and refine equipped discs.',
  },
  重新生成队伍方案: {
    title: 'Rebuild Team Plan',
    label: 'Team Loadouts',
    description: 'Regenerate a valid 18-disc squad plan for your current inventory.',
  },
  选择队伍并配装: {
    title: 'Choose Squad & Equip',
    label: 'Team Loadouts',
    description: 'Pick a team and optimize 18 Drive Discs from your inventory.',
  },
}

function localizeSharedAction(shared: NonNullable<DecisionWorld['nextAction']>, locale: AppLocale) {
  if (locale === 'zh-CN') return shared
  const matched = sharedActionEnOverrides[shared.title]
  if (matched) {
    return {
      ...shared,
      title: matched.title ?? shared.title,
      label: matched.label ?? shared.label,
      description: matched.description ?? shared.description,
    }
  }
  const fallbackLabel =
    shared.path === '/warehouse/discs'
      ? translate('nav.warehouse.label', undefined, locale)
      : translate('nav.team.label', undefined, locale)
  return {
    ...shared,
    title:
      shared.path === '/warehouse/discs'
        ? translate('nav.warehouse.label', undefined, locale)
        : translate('home.next.defaultTeam.title', undefined, locale),
    label: fallbackLabel,
    description:
      shared.path === '/warehouse/discs'
        ? translate('nav.warehouse.description', undefined, locale)
        : translate('home.next.defaultTeam.desc', undefined, locale),
  }
}

function hasSixResolvedDiscSlots(agent: DashboardAgent, discs: DashboardHomeData['discs']) {
  const ids = agent.equippedDiscIds
  if (!ids || ids.length !== 6 || new Set(ids).size !== 6) return false
  const discById = new Map(discs.map((disc) => [disc.id, disc]))
  const slots = ids.flatMap((id) => {
    const slot = discById.get(id)?.slot
    return slot !== undefined && Number.isInteger(slot) && slot >= 1 && slot <= 6 ? [slot] : []
  })
  return slots.length === 6 && new Set(slots).size === 6
}

function hasKnownApplicablePotential(agent: DashboardAgent) {
  if (!supportsPotentialImage(agent.agentId)) return true
  const value = agent.potentialImage
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 6
}

export function deriveDashboardDevelopmentGap(
  home: Pick<DashboardHomeData, 'roster' | 'discs'>,
  ownedAgents: readonly DashboardAgent[],
) {
  return ownedAgents.some((agent) => {
    const skills = inspectSkillInvestments(agent)
    return (
      agent.level !== 60 ||
      agent.completeness !== 'complete' ||
      !hasRecordedCurrentWEngine(agent, home.roster?.wEngines) ||
      skills.knownGapCount > 0 ||
      skills.unknownCount > 0 ||
      !hasKnownApplicablePotential(agent) ||
      !hasSixResolvedDiscSlots(agent, home.discs)
    )
  })
}

export function deriveDashboardNextAction({
  home,
  pendingStagingStatus,
  pendingStagingCount,
  pendingStagingRead,
  ownedAgents,
  savedTeamPlans,
  decisionWorld,
  locale = 'zh-CN',
}: {
  home: DashboardHomeData | undefined
  pendingStagingStatus: 'loading' | 'error' | 'pending' | 'none'
  pendingStagingCount: number | null
  pendingStagingRead: PendingStagingRead | undefined
  ownedAgents: DashboardAgent[]
  savedTeamPlans: DashboardDraft[]
  decisionWorld: DecisionWorld
  locale?: AppLocale
}): DashboardNextAction {
  const t = (key: MessageKey, params?: Record<string, string | number>) =>
    translate(key, params, locale)
  if (!home?.account)
    return {
      eyebrow: t('home.next.noAccount.eyebrow'),
      title: t('home.next.noAccount.title'),
      description: t('home.next.noAccount.desc'),
      label: t('home.next.noAccount.label'),
      path: '/system/scanner',
      icon: Database,
    }
  if (!home.discs.length && pendingStagingStatus === 'loading')
    return {
      eyebrow: t('home.next.stagingLoading.eyebrow'),
      title: t('home.next.stagingLoading.title'),
      description: t('home.next.stagingLoading.desc'),
      label: t('home.next.stagingLoading.label'),
      path: '/system/scanner',
      icon: ScanLine,
    }
  if (!home.discs.length && pendingStagingStatus === 'error')
    return {
      eyebrow: t('home.next.stagingError.eyebrow'),
      title: t('home.next.stagingError.title'),
      description: t('home.next.stagingError.desc', {
        message:
          pendingStagingRead?.status === 'error'
            ? pendingStagingRead.message
            : t('home.next.stagingError.fallbackMessage'),
      }),
      label: t('home.next.stagingError.label'),
      path: '/system/scanner',
      icon: ScanLine,
    }
  if (!home.discs.length && pendingStagingStatus === 'pending' && pendingStagingCount)
    return {
      eyebrow: t('home.next.stagingPending.eyebrow'),
      title: t('home.next.stagingPending.title'),
      description: t('home.next.stagingPending.desc', { count: pendingStagingCount }),
      label: t('home.next.stagingPending.label'),
      path: '/system/data/import-discs',
      icon: ScanLine,
    }
  if (!home.discs.length)
    return {
      eyebrow: t('home.next.noDiscs.eyebrow'),
      title: t('home.next.noDiscs.title'),
      description: t('home.next.noDiscs.desc'),
      label: t('home.next.noDiscs.label'),
      path: '/system/scanner',
      icon: ScanLine,
    }
  if (!ownedAgents.length)
    return {
      eyebrow: t('home.next.noAgents.eyebrow'),
      title: t('home.next.noAgents.title'),
      description: t('home.next.noAgents.desc'),
      label: t('home.next.noAgents.label'),
      path: '/assets/agents',
      icon: Users,
    }
  // The recorded roster is enough to choose this step while analysis is still loading.
  if (ownedAgents.length < 3 && !savedTeamPlans.length)
    return {
      eyebrow: t('home.next.fewAgents.eyebrow'),
      title: t('home.next.fewAgents.title'),
      description: t('home.next.fewAgents.desc'),
      label: t('home.next.fewAgents.label'),
      path: '/assets/agents',
      icon: Users,
    }
  const rawShared = decisionWorld.nextAction
  if (!rawShared)
    return {
      eyebrow: t('home.next.defaultTeam.eyebrow'),
      title: t('home.next.defaultTeam.title'),
      description: t('home.next.defaultTeam.desc'),
      label: t('home.next.defaultTeam.label'),
      path: '/loadouts/team',
      icon: Users,
    }
  const shared = localizeSharedAction(rawShared, locale)
  return {
    eyebrow:
      decisionWorld.status === 'stale'
        ? t('home.next.shared.staleEyebrow')
        : decisionWorld.run?.decisionAuthority.status === 'ready'
          ? t('home.next.shared.readyEyebrow')
          : t('home.next.shared.defaultEyebrow'),
    ...shared,
    path:
      shared.path === '/loadouts/team' && decisionWorld.status === 'stale'
        ? '/loadouts/team?reanalyze=1'
        : shared.path,
    description: shared.description,
    label: t('home.next.shared.continuePrefix', { label: shared.label }),
    icon:
      decisionWorld.status === 'stale'
        ? RefreshCw
        : shared.path === '/warehouse/discs'
          ? ShieldCheck
          : Users,
  }
}

export function deriveDashboardJourney({
  home,
  ownedAgents,
  savedTeamPlans,
  nextActionPath,
  decisionWorldStatus,
  locale = 'zh-CN',
}: {
  home: DashboardHomeData
  ownedAgents: DashboardAgent[]
  savedTeamPlans: DashboardDraft[]
  nextActionPath: string
  decisionWorldStatus: string
  locale?: AppLocale
}): DashboardJourneyStep[] {
  const t = (key: MessageKey, params?: Record<string, string | number>) =>
    translate(key, params, locale)
  const developmentGap = deriveDashboardDevelopmentGap(home, ownedAgents)
  const journeyCore = [
    {
      label: t('nav.scanner.label'),
      description: home.discs.length
        ? t('home.journey.scanner.hasDiscs', { count: home.discs.length })
        : t('home.journey.scanner.empty'),
      path: '/system/scanner',
      icon: ScanLine,
      ready: Boolean(home?.discs.length),
    },
    {
      label: t('nav.assets.label'),
      description: home.account
        ? ownedAgents.length
          ? t('home.journey.assets.hasAgents', { count: ownedAgents.length })
          : t('home.journey.assets.awaitingAgents')
        : t('home.journey.assets.noAccount'),
      path: '/assets',
      icon: Database,
      ready: Boolean(home?.account && ownedAgents.length),
    },
    {
      label: t('nav.development.label'),
      description: ownedAgents.length
        ? developmentGap
          ? t('home.journey.development.hasGap')
          : t('home.journey.development.ready')
        : t('home.journey.development.awaitingAgents'),
      path: '/development',
      icon: Sparkles,
      ready: Boolean(ownedAgents.length && !developmentGap),
    },
    {
      label: t('nav.team.label'),
      description: savedTeamPlans.length
        ? t('home.journey.team.savedPlans', { count: savedTeamPlans.length })
        : t('home.journey.team.awaitingPlans'),
      path: '/loadouts/team',
      icon: Users,
      ready: Boolean(savedTeamPlans?.length),
    },
    {
      label: t('nav.warehouse.label'),
      description: savedTeamPlans.length
        ? t('home.journey.warehouse.withPlans')
        : t('home.journey.warehouse.default'),
      path: '/warehouse/discs',
      icon: ShieldCheck,
      ready: false,
    },
  ]
  const currentJourneyIndex = journeyCore.findIndex(
    (step) =>
      nextActionPath === step.path ||
      nextActionPath.startsWith(`${step.path}/`) ||
      nextActionPath.startsWith(`${step.path}?`),
  )
  const recoveryJourneyIndex = decisionWorldStatus === 'stale' ? 3 : -1
  return journeyCore.map((step, index) => ({
    ...step,
    state:
      index === recoveryJourneyIndex
        ? ('recovery' as const)
        : index === currentJourneyIndex
          ? ('current' as const)
          : step.ready
            ? ('ready' as const)
            : ('upcoming' as const),
  }))
}

const headlinePairs: Readonly<Record<string, readonly [string, string]>> = {
  创建账户并扫描: ['创建账户', '开始扫描'],
  继续完成当前方案: ['继续完成', '当前方案'],
  更新配装建议: ['更新', '配装建议'],
  建立或恢复账户: ['建立或恢复', '本地账户'],
  扫描或导入本地数据: ['扫描或导入', '本地资料'],
  继续检查并导入: ['继续检查', '确认导入'],
  等待扫描结果: ['等待读取', '扫描结果'],
  重新读取扫描结果: ['重新读取', '扫描结果'],
  记录代理人资料: ['记录代理人', '已有装备'],
  重新生成队伍方案: ['恢复队伍', '配装方案'],
  选择队伍并配装: ['选择队伍', '搭配装备'],
  'Create Account & Import': ['Create Account', 'Start Importing'],
  'Continue Current Plan': ['Continue Your', 'Current Plan'],
  'Refresh Loadout Advice': ['Refresh', 'Loadout Advice'],
  'Scan or Import Local Data': ['Scan or Import', 'Local Data'],
  'Review & Confirm Import': ['Review &', 'Confirm Import'],
  'Waiting for Scan Results': ['Waiting for', 'Scan Results'],
  'Reload Scan Results': ['Reload', 'Scan Results'],
  'Record Your Agents': ['Record Your', 'Owned Agents'],
  'Rebuild Team Plan': ['Rebuild', 'Squad Loadout'],
  'Choose Squad & Equip': ['Choose Squad', 'Equip Discs'],
  'Disc Analysis': ['Inspect Disc', 'Inventory'],
}

export function deriveDashboardHeadline(
  title: string,
  locale: AppLocale = 'zh-CN',
): [string, string] {
  const pair = headlinePairs[title]
  if (pair) return [pair[0], pair[1]]
  return locale === 'en' ? ['Review Current', 'Squad Plan'] : ['查看当前', '队伍方案']
}

export function deriveDashboardNextSignal({
  hasAccount,
  hasDiscs,
  decisionWorld,
  retryingAccountRead,
  pendingStagingStatus,
  pendingStagingRead,
  savedTeamPlansLength,
  retryAnalysis,
  setPendingStagingRetry,
  locale = 'zh-CN',
}: {
  hasAccount: boolean
  hasDiscs: boolean
  decisionWorld: DecisionWorld
  retryingAccountRead: boolean
  pendingStagingStatus: 'loading' | 'error' | 'pending' | 'none'
  pendingStagingRead: PendingStagingRead | undefined
  savedTeamPlansLength: number
  retryAnalysis: () => void
  setPendingStagingRetry: (updater: (value: number) => number) => void
  locale?: AppLocale
}) {
  const t = (key: MessageKey, params?: Record<string, string | number>) =>
    translate(key, params, locale)
  const ordinaryNextSignal =
    decisionWorld.status === 'stale'
      ? {
          label: t('home.signal.stale.label'),
          summary: t('home.signal.stale.summary'),
        }
      : savedTeamPlansLength
        ? {
            label: t('home.signal.saved.label', { count: savedTeamPlansLength }),
            summary: t('home.signal.saved.summary'),
          }
        : {
            label: t('home.signal.default.label'),
            summary: t('home.signal.default.summary'),
            hidden: true,
          }

  if (hasAccount && (decisionWorld.calculation || retryingAccountRead)) {
    return {
      label:
        decisionWorld.calculation?.phase === 'reading_account'
          ? t('home.signal.calc.reading')
          : decisionWorld.calculation?.phase === 'preparing_rules'
            ? t('home.signal.calc.preparing')
            : t('home.signal.calc.analyzing'),
      summary: t('home.signal.calc.summary'),
      busy: true,
      action: decisionWorld.cancelCalculation
        ? { label: t('home.signal.calc.stop'), onClick: decisionWorld.cancelCalculation }
        : undefined,
    }
  }

  if (hasAccount && decisionWorld.calculationCancelled && decisionWorld.status !== 'error') {
    return {
      label: t('home.signal.cancelled.label'),
      summary: '',
      action: { label: t('home.signal.cancelled.action'), onClick: retryAnalysis },
    }
  }

  if (hasAccount && decisionWorld.analysisIssue) {
    return {
      label: t('home.signal.issue.label'),
      summary: decisionWorld.analysisIssue.message,
      alert: true,
      action: { label: t('home.signal.issue.action'), onClick: retryAnalysis },
    }
  }

  if (hasAccount && decisionWorld.status === 'error') {
    return {
      label: t('home.signal.error.label'),
      summary: decisionWorld.message,
      alert: true,
      action: {
        label: decisionWorld.canRepairApplicationData
          ? t('home.signal.error.repair')
          : t('home.signal.error.retry'),
        onClick: retryAnalysis,
      },
    }
  }

  if (hasAccount && !hasDiscs && pendingStagingStatus === 'loading') {
    return {
      label: t('home.signal.stagingLoading.label'),
      summary: t('home.signal.stagingLoading.summary'),
      busy: true,
    }
  }

  if (hasAccount && !hasDiscs && pendingStagingStatus === 'error') {
    return {
      label: t('home.signal.stagingError.label'),
      summary:
        pendingStagingRead?.status === 'error'
          ? t('home.signal.stagingError.withMessage', { message: pendingStagingRead.message })
          : t('home.signal.stagingError.fallback'),
      alert: true,
      action: {
        label: t('home.signal.stagingError.action'),
        onClick: () => setPendingStagingRetry((value) => value + 1),
      },
    }
  }

  return ordinaryNextSignal
}
