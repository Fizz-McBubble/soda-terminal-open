import type { LucideIcon } from 'lucide-react'
import { Archive, House, ScanLine, ShieldCheck, Sparkles, Users } from 'lucide-react'
import { translate, type AppLocale } from './i18n/core'

export type NavigationItem = {
  label: string
  path: string
  icon: LucideIcon
  description: string
  available?: boolean
}
export type NavigationGroup = { label: string; items: NavigationItem[] }
export type Breadcrumb = { label: string; path?: string }
export type RouteMeta = {
  title: string
  group?: string
  breadcrumbs: Breadcrumb[]
  backTo?: string
  backLabel?: string
}

export function getNavigationGroups(locale: AppLocale = 'zh-CN'): NavigationGroup[] {
  const t = (key: Parameters<typeof translate>[0]) => translate(key, undefined, locale)
  return [
    {
      label: '',
      items: [
        {
          label: t('nav.home.label'),
          path: '/',
          icon: House,
          description: t('nav.home.description'),
          available: true,
        },
        {
          label: t('nav.scanner.label'),
          path: '/system/scanner',
          icon: ScanLine,
          description: t('nav.scanner.description'),
          available: true,
        },
        {
          label: t('nav.assets.label'),
          path: '/assets',
          icon: ShieldCheck,
          description: t('nav.assets.description'),
          available: true,
        },
        {
          label: t('nav.development.label'),
          path: '/development',
          icon: Sparkles,
          description: t('nav.development.description'),
          available: true,
        },
        {
          label: t('nav.team.label'),
          path: '/loadouts/team',
          icon: Users,
          description: t('nav.team.description'),
          available: true,
        },
        {
          label: t('nav.warehouse.label'),
          path: '/warehouse/discs',
          icon: Archive,
          description: t('nav.warehouse.description'),
          available: true,
        },
      ],
    },
  ]
}

export function getQuickActions(locale: AppLocale = 'zh-CN') {
  const t = (key: Parameters<typeof translate>[0]) => translate(key, undefined, locale)
  return [
    { label: t('nav.quickAction.scanner'), path: '/system/scanner', icon: ScanLine, tone: 'cyan' },
    {
      label: t('nav.quickAction.warehouse'),
      path: '/warehouse/discs',
      icon: Archive,
      tone: 'orange',
    },
  ] as const
}

export function getMobileNavigation(locale: AppLocale = 'zh-CN') {
  const t = (key: Parameters<typeof translate>[0]) => translate(key, undefined, locale)
  return [
    { label: t('nav.home.mobile'), path: '/', icon: House },
    { label: t('nav.scanner.mobile'), path: '/system/scanner', icon: ScanLine },
    { label: t('nav.assets.mobile'), path: '/assets', icon: ShieldCheck },
    { label: t('nav.development.mobile'), path: '/development', icon: Sparkles },
    { label: t('nav.team.mobile'), path: '/loadouts/team', icon: Users },
    { label: t('nav.warehouse.mobile'), path: '/warehouse/discs', icon: Archive },
  ] as const
}

export const navigationGroups: NavigationGroup[] = getNavigationGroups('zh-CN')
export const quickActions = getQuickActions('zh-CN')
export const mobileNavigation = getMobileNavigation('zh-CN')
export const allNavigationItems = navigationGroups.flatMap((group) => group.items)

export function getActiveNavigation(isCurrent: (path: string) => boolean) {
  const index = allNavigationItems.findIndex(({ path }) => isCurrent(path))
  return {
    currentNavigation: allNavigationItems[index],
    currentNavigationIndex: index === -1 ? allNavigationItems.length : index,
  }
}

export function routeSectionFor(path: string) {
  if (path.startsWith('/assets')) return 'assets'
  if (path.startsWith('/development')) return 'development'
  if (path.startsWith('/loadouts')) return 'teams'
  if (path.startsWith('/warehouse')) return 'warehouse'
  if (path.startsWith('/system')) return 'system'
  return 'home'
}

export function isPrimaryNavigationCurrent(path: string, pathname: string) {
  if (path === '/') return pathname === '/'
  if (path === '/system/scanner')
    return pathname === '/system/scanner' || pathname === '/system/data/import-discs'
  if (path === '/assets')
    return pathname.startsWith('/assets') || pathname === '/system/data' || pathname === '/roster'

  if (path === '/development')
    return pathname.startsWith('/development') || pathname.startsWith('/optimizer/agent')
  if (path === '/loadouts/team')
    return (
      pathname.startsWith('/loadouts/team') ||
      pathname.startsWith('/loadouts/plans/') ||
      pathname.startsWith('/optimizer/team') ||
      pathname === '/optimizer'
    )

  return pathname === path || pathname.startsWith(`${path}/`)
}

export function getRouteMeta(pathname: string, locale: AppLocale = 'zh-CN'): RouteMeta {
  const t = (key: Parameters<typeof translate>[0]) => translate(key, undefined, locale)
  if (pathname === '/loadouts' || pathname.startsWith('/loadouts/')) {
    const isSavedPlan = pathname.startsWith('/loadouts/plans/')
    const isTeam =
      pathname === '/loadouts/team' || pathname.startsWith('/loadouts/team/') || isSavedPlan
    const isAgent = pathname === '/loadouts/agent' || pathname.startsWith('/loadouts/agent/')
    const isPortfolio = pathname === '/loadouts/team/portfolio'
    const isResult = isSavedPlan || /\/(team|agent)\/[^/]+$/.test(pathname)
    const selectionPath = isAgent ? '/loadouts/agent' : '/loadouts/team'
    const loadoutLabel = isTeam
      ? t('route.title.teamLoadout')
      : isAgent
        ? t('route.title.agentLoadout')
        : t('route.title.planLoadout')
    const planLabel = isTeam
      ? t('route.title.teamPlan')
      : isAgent
        ? t('route.title.agentPlan')
        : t('route.title.planResult')
    const backScopeLabel = isTeam
      ? t('route.back.teamLoadout')
      : isAgent
        ? t('route.back.agentLoadout')
        : t('route.back.planLoadout')
    return {
      title: isTeam ? t('route.title.teamLoadout') : isResult ? planLabel : loadoutLabel,
      group: t('route.group.loadouts'),
      breadcrumbs: [
        { label: loadoutLabel, path: selectionPath },
        ...(isResult
          ? [
              {
                label: isSavedPlan
                  ? t('route.title.savedPlan')
                  : isPortfolio
                    ? t('route.title.teamLoadout')
                    : t('route.title.planResult'),
              },
            ]
          : []),
      ],
      backTo: isResult ? selectionPath : '/',
      backLabel: isResult ? backScopeLabel : t('route.back.home'),
    }
  }
  if (pathname === '/warehouse/discs') {
    return {
      title: t('route.title.warehouse'),
      group: t('route.group.warehouse'),
      breadcrumbs: [{ label: t('route.title.warehouse') }],
      backTo: '/',
      backLabel: t('route.back.home'),
    }
  }
  if (import.meta.env.DEV && pathname === '/system/data/audit') {
    return {
      title: t('route.title.readonlyAudit'),
      breadcrumbs: [
        { label: t('route.group.localSystem') },
        { label: t('route.title.readonlyAudit') },
      ],
      backTo: '/system/data',
      backLabel: t('route.back.dataCenter'),
    }
  }
  if (pathname === '/') {
    return { title: t('route.title.home'), breadcrumbs: [{ label: t('route.title.home') }] }
  }
  if (pathname === '/development' || pathname.startsWith('/development/')) {
    const isWorkbench = /^\/development\/[^/]+$/.test(pathname)
    const isComparison = /^\/development\/[^/]+\/loadouts$/.test(pathname)
    const agentId = pathname.split('/')[2]
    return {
      title: t('route.title.development'),
      group: t('route.group.development'),
      breadcrumbs: [
        { label: t('route.title.development'), path: '/development' },
        ...(isWorkbench || isComparison
          ? [{ label: t('route.title.developmentWorkbench'), path: `/development/${agentId}` }]
          : []),
        ...(isComparison ? [{ label: t('route.title.loadoutCompare') }] : []),
      ],
      backTo: isComparison ? `/development/${agentId}` : isWorkbench ? '/development' : undefined,
    }
  }
  if (pathname === '/agents' || pathname.startsWith('/agents/'))
    return {
      title: t('route.title.development'),
      group: t('route.group.primaryTask'),
      breadcrumbs: [{ label: t('route.title.development') }],
      backTo: '/development',
      backLabel: t('route.back.agentDirectory'),
    }
  if (pathname === '/assets' || /^\/assets\/(agents|wengines|bangboos|discs)$/.test(pathname)) {
    return {
      title: t('route.title.assets'),
      group: t('route.group.localArchive'),
      breadcrumbs: [{ label: t('route.title.assets') }],
      backTo: '/',
      backLabel: t('route.back.home'),
    }
  }
  if (pathname === '/assets/account') {
    return {
      title: t('route.title.accountBackup'),
      group: t('route.group.assets'),
      breadcrumbs: [
        { label: t('route.title.assets'), path: '/assets' },
        { label: t('route.title.accountBackup') },
      ],
      backTo: '/assets',
      backLabel: t('route.back.assets'),
    }
  }
  if (pathname === '/workbench/disc-analysis') {
    return {
      title: t('route.title.discAppraisal'),
      group: t('route.group.dataAndTools'),
      breadcrumbs: [
        { label: t('route.group.dataAndTools'), path: '/system/data' },
        { label: t('route.title.discBackfill') },
      ],
      backTo: '/',
      backLabel: t('route.back.overview'),
    }
  }
  if (pathname === '/system/data/import-discs') {
    return {
      title: t('route.title.importDiscs'),
      group: t('route.group.scanner'),
      breadcrumbs: [
        { label: t('route.title.scanner'), path: '/system/scanner' },
        { label: t('route.title.importDiscs') },
      ],
      backTo: '/system/scanner',
      backLabel: t('route.back.scanner'),
    }
  }
  if (pathname === '/system/scanner') {
    return {
      title: t('route.title.scanner'),
      group: t('route.group.localFlow'),
      breadcrumbs: [{ label: t('route.title.scanner') }],
      backTo: '/',
      backLabel: t('route.back.home'),
    }
  }
  if (pathname === '/system/help') {
    return {
      title: t('route.title.help'),
      group: t('route.group.help'),
      breadcrumbs: [{ label: t('route.title.help') }],
      backTo: '/',
      backLabel: t('route.back.home'),
    }
  }
  if (pathname === '/knowledge/build') {
    return {
      title: t('route.title.buildAdvice'),
      group: t('route.group.lowFreqContext'),
      breadcrumbs: [
        { label: t('route.group.lowFreqContext'), path: '/system/data' },
        { label: t('route.title.buildAdvice') },
      ],
      backTo: '/assets/agents',
      backLabel: t('route.back.agentAssets'),
    }
  }
  if (pathname === '/knowledge/data')
    return {
      title: t('route.title.versionData'),
      group: t('route.group.lowFreqContext'),
      breadcrumbs: [
        { label: t('route.group.lowFreqContext'), path: '/system/data' },
        { label: t('route.title.versionData') },
      ],
      backTo: '/',
      backLabel: t('route.back.home'),
    }
  if (
    pathname === '/optimizer' ||
    /^\/optimizer\/(team|agent)(?:\/[^/]+)?$/.test(pathname) ||
    pathname === '/optimizer/compare' ||
    pathname.startsWith('/optimizer/plans/')
  ) {
    const isOptimizerRoot = pathname === '/optimizer'
    const isTeam = pathname.includes('/team')
    const isResult =
      /^\/optimizer\/(team|agent)\//.test(pathname) ||
      pathname === '/optimizer/compare' ||
      pathname.startsWith('/optimizer/plans/')
    const loadoutLabel = isTeam ? t('route.title.teamLoadout') : t('route.title.agentLoadout')
    const planLabel = isTeam ? t('route.title.teamPlan') : t('route.title.agentPlan')
    return {
      title: isOptimizerRoot ? t('route.title.teamLoadout') : isResult ? planLabel : loadoutLabel,
      group: t('route.group.primaryTask'),
      breadcrumbs: [
        { label: t('route.title.loadoutShort'), path: '/optimizer/team' },
        { label: loadoutLabel, path: `/optimizer/${isTeam ? 'team' : 'agent'}` },
        {
          label:
            pathname === '/optimizer/compare'
              ? t('route.title.loadoutCompare')
              : pathname.startsWith('/optimizer/plans/')
                ? t('route.title.savedPlan')
                : isResult
                  ? t('route.title.planResult')
                  : t('route.title.selectTarget'),
        },
      ],
      backTo: isResult ? `/optimizer/${isTeam ? 'team' : 'agent'}` : '/optimizer/team',
      backLabel: isResult ? t('route.back.selection') : t('route.back.teamLoadout'),
    }
  }
  if (pathname.startsWith('/assets/discs/')) {
    const isEditing = pathname.endsWith('/edit')
    return {
      title: isEditing ? t('route.title.editDiscArchive') : t('route.title.archivedDisc'),
      group: t('route.group.assets'),
      breadcrumbs: [
        { label: t('route.title.assets'), path: '/assets' },
        { label: t('route.title.discsShort'), path: '/assets/discs' },
        { label: isEditing ? t('route.title.editArchive') : t('route.title.archivedDetail') },
      ],
      backTo: '/assets/discs',
      backLabel: t('route.back.discWarehouse'),
    }
  }
  if (pathname.startsWith('/assault/results/')) {
    return {
      title: t('route.title.teamPlanResult'),
      group: t('route.group.teamLoadout'),
      breadcrumbs: [
        { label: t('route.title.teamLoadout'), path: '/loadouts/team' },
        { label: t('route.title.planResultShort') },
      ],
      backTo: '/loadouts/team',
      backLabel: t('route.back.teamLoadout'),
    }
  }
  const localizedGroups = getNavigationGroups(locale)
  const item = localizedGroups.flatMap((group) => group.items).find((c) => c.path === pathname)
  if (item) {
    const group = localizedGroups.find((candidate) => candidate.items.includes(item))?.label
    return {
      title: item.label,
      group,
      breadcrumbs: [{ label: group ?? t('route.group.feature') }, { label: item.label }],
      backTo: '/',
      backLabel: t('route.back.overview'),
    }
  }
  return {
    title: t('route.title.notFound'),
    breadcrumbs: [{ label: t('route.title.notFound') }],
    backTo: '/',
    backLabel: t('route.back.overview'),
  }
}
