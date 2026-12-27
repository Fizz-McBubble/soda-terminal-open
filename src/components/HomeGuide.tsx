import type { RefObject } from 'react'
import { Link } from 'react-router-dom'
import { useAppLocale } from '../i18n/useAppLocale'
import type { F5HomeJourneyItem } from './F5GoldenViews'
import { JourneyGuide } from './JourneyGuide'

export function HomeGuide({
  list,
  steps,
  primary,
  agentCount,
  discCount,
}: {
  list: RefObject<HTMLOListElement | null>
  steps: F5HomeJourneyItem[]
  primary: { label: string; route: string }
  agentCount: number
  discCount: number
}) {
  const en = useAppLocale() === 'en'
  const path = primary.route.split(/[?#]/)[0]
  const confirmingImport = path === '/system/data/import-discs'
  const scan = confirmingImport ? path : '/system/scanner',
    assets = '/assets',
    solo = '/development',
    team = '/loadouts/team',
    inventory = '/warehouse/discs'
  const help: Record<string, string> = en
    ? {
        [scan]: confirmingImport
          ? 'Check the receiving account and review the scan results before confirming the import.'
          : 'On Windows, use Quick Read for your roster and gear or Screen Scan for S-Rank Discs. Already have a file? Import it directly.',
        [assets]:
          'Check one Agent you want to build and their W-Engine. If you only scanned Discs, add that Agent here.',
        [solo]:
          'Try an automatic build first. To accept either CRIT stat, choose both under Disc preferences → Main stats → Slot 4.',
        [team]:
          'Choose three Agents to share 18 Discs. Compare the swaps before saving. Your in-game gear stays as it is.',
        [inventory]:
          'Check who could use a Disc before marking it. Marking never dismantles Discs.',
      }
    : {
        [scan]: confirmingImport
          ? '核对接收账户和扫描结果，再确认导入。'
          : '想一起读代理人和装备，选资产快读。只扫 S 级盘，选画面扫描。已有文件也能直接导入。',
        [assets]: '先核对一名想练的代理人和音擎。只扫了盘的话，在这里补录这名代理人就够了。',
        [solo]:
          '选一名代理人，先自动配盘。想要双暴任选，在「选盘条件」的主词条里，给 4 号位同时选暴击率和暴击伤害。',
        [team]:
          '选三人一起分配 18 张盘。看清谁要换盘、谁要借盘，再保存方案。游戏里的装备不会改变。',
        [inventory]: '先看一张盘能给谁用，再决定保留或强化。补标只改标记，不会分解驱动盘。',
      }
  const current = steps.find((s) => path === s.path || path.startsWith(s.path + '/'))?.path
  const core =
    current === scan && discCount
      ? [scan, assets]
      : !discCount
        ? [scan, assets, solo]
        : agentCount < 3
          ? [solo, inventory, assets]
          : [team, solo, inventory]
  const order = current ? [current, ...core.filter((x) => x !== current)] : core
  const guide = order.slice(0, 3).flatMap((p) => {
    const i = steps.findIndex((s) => s.path === p)
    const item = steps[i]
    if (!item) return []
    return [
      {
        target: () =>
          list.current?.querySelector<HTMLElement>('li:nth-child(' + (i + 1) + ')') ?? null,
        label: item.label,
        description: help[p] ?? item.description,
        action: p === current ? primary.label : (en ? 'Open ' : '前往') + item.label,
        link: { component: Link, to: p === current ? primary.route : p },
      },
    ]
  })
  return <JourneyGuide label={en ? 'Quick tour' : '新手导览'} steps={guide} />
}
