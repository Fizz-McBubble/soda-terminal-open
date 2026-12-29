import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useRouteViewTransition } from '../motion/viewTransition'
import { Compass, CornerDownLeft, Search, X } from 'lucide-react'
import { translate, useI18n } from '../i18n'
import { getAgentSignatureHex } from './share/agentSignatureColors'
import publicAssetCatalog from '../application/publicAssetCatalog.data.json'
import { agentCatalog } from '../i18n/localizedRosterNames'
import { resolveAgentName } from '../i18n/entityDictionary'
import {
  currentReleasedIdentityMap,
  resolveCurrentReleasedIdentity,
} from '../gameDataPacks/currentReleasedIdentityMap'
import './GlobalCommandPalette.css'

interface CommandPaletteItem {
  readonly id: string
  readonly kind: 'page' | 'agent'
  readonly agentId?: string
  readonly label: string
  readonly alternateLabel?: string
  readonly secondary?: string
  readonly path: string
  readonly keywords: string
}

const agentReleaseRank = new Map<string, number>(
  publicAssetCatalog.agents.map((agent, index) => [agent.stableId, index]),
)

function buildAllReleasedAgents(): readonly { id: string; zh: string; en: string }[] {
  const byId = new Map<string, string>()
  for (const [id, name] of agentCatalog) {
    byId.set(resolveCurrentReleasedIdentity(id), name)
  }
  for (const entry of currentReleasedIdentityMap.entries) {
    if (entry.releaseState === 'released' && entry.stableId.startsWith('agent-')) {
      byId.set(entry.stableId, entry.playerName)
    }
  }
  return Array.from(byId.entries())
    .sort(([leftId], [rightId]) => {
      const leftRank = agentReleaseRank.get(leftId) ?? Number.MAX_SAFE_INTEGER
      const rightRank = agentReleaseRank.get(rightId) ?? Number.MAX_SAFE_INTEGER
      return leftRank - rightRank
    })
    .map(([id, zh]) => ({
      id,
      zh,
      en: resolveAgentName(id, zh, 'en'),
    }))
}

const releasedAgents = buildAllReleasedAgents()

function filterCommandPaletteItems(
  items: readonly CommandPaletteItem[],
  rawQuery: string,
  maxAgents = 12,
): readonly CommandPaletteItem[] {
  const q = rawQuery.trim().toLowerCase()
  if (!q) {
    const pages = items.filter((item) => item.kind === 'page')
    const sampleAgents = items.filter((item) => item.kind === 'agent').slice(0, 6)
    return [...pages, ...sampleAgents]
  }
  const titles: CommandPaletteItem[] = []
  const pages: CommandPaletteItem[] = []
  const agents: CommandPaletteItem[] = []
  for (const item of items) {
    if (item.kind === 'agent') {
      if (agents.length < maxAgents && item.keywords.includes(q)) agents.push(item)
    } else if (
      item.label.toLowerCase().includes(q) ||
      item.alternateLabel?.toLowerCase().includes(q)
    ) {
      titles.push(item)
    } else if (item.keywords.includes(q) || item.secondary?.toLowerCase().includes(q)) {
      pages.push(item)
    }
  }
  return [...titles, ...pages, ...agents]
}

export default function GlobalCommandPalette({
  hasAccount,
  onClose,
}: {
  hasAccount: boolean
  onClose: () => void
}) {
  const { locale } = useI18n()
  const en = locale === 'en'
  const navigate = useNavigate()
  const { pathname: currentPath } = useLocation()
  const viewTransition = useRouteViewTransition()
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const dialogRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  const allItems = useMemo<readonly CommandPaletteItem[]>(() => {
    const assetsPath = hasAccount ? '/assets/agents' : '/assets'
    const pageLabel = (zh: string, english: string) => ({
      label: en ? english : zh,
      alternateLabel: en ? zh : english,
    })
    const pages: CommandPaletteItem[] = [
      {
        id: 'page-home',
        kind: 'page',
        ...pageLabel('首页', 'Home'),
        secondary: en ? 'Overview & quick start' : '总览与快速入口',
        path: '/',
        keywords: 'home 首页 overview start',
      },
      {
        id: 'page-team',
        kind: 'page',
        ...pageLabel('队伍配装', 'Team Loadouts'),
        secondary: en ? 'Recommendations & multi-team plans' : '已拥有角色配队与多队不共盘搭配',
        path: '/loadouts/team',
        keywords: 'team loadout box 队伍 配装 推荐 阵容 multi',
      },
      {
        id: 'page-dev',
        kind: 'page',
        ...pageLabel('代理人养成', 'Agent Builds'),
        secondary: en
          ? 'Stat targets, skills & W-Engines'
          : `${releasedAgents.length} 名代理人达标毕业、技能与音擎`,
        path: '/development',
        keywords: 'development build agent 代理人 养成 达标 毕业 技能 音擎',
      },
      {
        id: 'page-warehouse',
        kind: 'page',
        ...pageLabel('驱动盘分析', 'Disc Analysis'),
        secondary: en ? 'Retention & salvage candidates' : '单盘留存与可清理候选',
        path: '/warehouse/discs',
        keywords: 'warehouse discs salvage 驱动盘 分析 清理 仓库 补标',
      },
      {
        id: 'page-assets',
        kind: 'page',
        ...pageLabel('我的资产', 'My Assets'),
        secondary: en ? 'Agents, W-Engines, Bangboos & Discs' : '代理人、音擎、邦布与驱动盘',
        path: assetsPath,
        keywords: 'assets roster wengine bangboo 我的资产 代理人 音擎 邦布 图鉴',
      },
      {
        id: 'page-account-backup',
        kind: 'page',
        ...pageLabel('账户与备份', 'Account & Backup'),
        secondary: en
          ? 'Switch accounts, export JSON & recovery copies'
          : '切换账户、导出备份、ZOD 与恢复副本',
        path: hasAccount ? '/assets/account' : '/assets',
        keywords: 'account backup restore json zod recovery 账户 备份 恢复 副本 导出',
      },
      {
        id: 'page-scanner',
        kind: 'page',
        ...pageLabel('扫描与导入', 'Scan & Import'),
        secondary: en ? 'Screen Scan, Quick Read & JSON' : '画面扫描、资产快读与 JSON 导入',
        path: '/system/scanner',
        keywords: 'scanner import json quick read 扫描 导入 快读 下载 cnb',
      },
      {
        id: 'page-methodology',
        kind: 'page',
        ...pageLabel(
          translate('help.methodology.heading', undefined, 'zh-CN'),
          translate('help.methodology.heading', undefined, 'en'),
        ),
        secondary: en ? 'Team ratings, builds and discs to keep' : '队伍评级、配装分和留盘建议',
        path: '/system/help#methodology',
        keywords: 'methodology scoring tier 评分 口径 白盒 说明 help',
      },
      {
        id: 'page-help',
        kind: 'page',
        ...pageLabel('帮助与隐私', 'Help & Privacy'),
        secondary: en ? 'Local storage, diagnostics & cache refresh' : '资料保存、诊断与离线刷新',
        path: '/system/help',
        keywords: 'help privacy cache offline 帮助 隐私 诊断 缓存 离线',
      },
    ]

    const agents: CommandPaletteItem[] = releasedAgents.map(({ id, zh, en: enName }) => {
      const slug = id.replace(/^agent-/, '')
      return {
        id: `agent-jump-${id}`,
        kind: 'agent',
        agentId: id,
        label: en ? enName : zh,
        secondary: en ? 'Agent Build' : '代理人养成',
        path: `/development/${id}`,
        keywords: `${zh} ${enName} ${slug} ${id} 养成 build`.toLowerCase(),
      }
    })
    return [...pages, ...agents]
  }, [en, hasAccount])

  const results = useMemo(() => filterCommandPaletteItems(allItems, query), [allItems, query])
  const clampedIndex = results.length === 0 ? -1 : Math.min(activeIndex, results.length - 1)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    // A pointer click on a non-interactive header can leave focus on the document body.
    const handleDialogKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
      const dialog = dialogRef.current
      if (event.key !== 'Tab' || !dialog) return
      // Keep each result tabbable. The close button is last when there are no matches.
      const first = inputRef.current
      const buttons = dialog.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')
      const last = buttons[buttons.length - 1]
      const active = document.activeElement
      if (!dialog.contains(active) || active === (event.shiftKey ? first : last)) {
        event.preventDefault()
        const target = event.shiftKey ? last : first
        target?.focus()
      }
    }
    window.addEventListener('keydown', handleDialogKeyDown)
    return () => window.removeEventListener('keydown', handleDialogKeyDown)
  }, [onClose])

  useEffect(() => {
    if (clampedIndex < 0) return
    const el = listRef.current?.querySelector<HTMLElement>(`[data-cmdk-index="${clampedIndex}"]`)
    el?.scrollIntoView?.({ block: 'nearest' })
  }, [clampedIndex])

  function selectItem(item: CommandPaletteItem) {
    const [pathname, hash] = item.path.split('#')
    const search = en ? '?lang=en' : ''
    navigate(
      { pathname, search, hash: hash ? `#${hash}` : '' },
      { viewTransition: viewTransition && pathname !== currentPath },
    )
    onClose()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || event.keyCode === 229 || results.length === 0) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((prev) => (prev + 1) % results.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length)
    } else if (event.key === 'Enter' && clampedIndex >= 0) {
      event.preventDefault()
      selectItem(results[clampedIndex])
    }
  }

  return (
    <div
      className="f5v-cmdk-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={dialogRef}
        className="f5v-cmdk-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={en ? 'Quick jump command palette' : '全局快捷跳转'}
      >
        <div className="f5v-cmdk-header">
          <Search className="f5v-cmdk-search-icon" size={16} aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            onKeyDown={handleKeyDown}
            className="f5v-cmdk-input"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActiveIndex(0)
            }}
            placeholder={
              en
                ? 'Jump to any page or Agent (e.g. Sunbringer, Miyabi, Discs)…'
                : `直达任意板块或 ${releasedAgents.length} 名代理人（如 挽昼、星见雅、驱动盘）…`
            }
            aria-label={en ? 'Search pages and Agents' : '搜索板块或代理人'}
            aria-autocomplete="list"
            aria-controls={listId}
            aria-activedescendant={
              clampedIndex < 0 ? undefined : `${listId}-${results[clampedIndex].id}`
            }
          />
          <button
            type="button"
            className="f5v-cmdk-close"
            onClick={onClose}
            aria-label={en ? 'Close quick jump' : '关闭快捷跳转'}
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>

        <div
          ref={listRef}
          id={listId}
          className="f5v-cmdk-list"
          role="listbox"
          aria-label={en ? 'Pages and Agents' : '板块与代理人'}
        >
          {results.length === 0 ? (
            <p className="f5v-cmdk-empty" role="status">
              {en ? 'No matching page or Agent found.' : '未找到匹配的板块或代理人。'}
            </p>
          ) : (
            results.map((item, idx) => {
              const active = idx === clampedIndex
              const prevKind = idx > 0 ? results[idx - 1]?.kind : null
              const showGroupHeader = item.kind !== prevKind
              const sigHex = item.agentId ? getAgentSignatureHex(item.agentId) : undefined
              return (
                <div className="f5v-cmdk-row-wrap" key={item.id}>
                  {showGroupHeader ? (
                    <div className="f5v-cmdk-group-label" role="presentation">
                      {item.kind === 'page'
                        ? en
                          ? 'Sections'
                          : '板块导航'
                        : en
                          ? `Agents (${releasedAgents.length})`
                          : `代理人（${releasedAgents.length}）`}
                    </div>
                  ) : null}
                  <button
                    type="button"
                    role="option"
                    id={`${listId}-${item.id}`}
                    aria-selected={active}
                    data-cmdk-index={idx}
                    className={`f5v-cmdk-item${active ? ' is-active' : ''}`}
                    style={sigHex ? ({ '--agent-sig': sigHex } as CSSProperties) : undefined}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onFocus={() => setActiveIndex(idx)}
                    onClick={() => selectItem(item)}
                  >
                    <span
                      className={`f5v-cmdk-item__icon${item.kind === 'agent' ? ' is-agent' : ''}`}
                      aria-hidden="true"
                    >
                      {item.kind === 'agent' ? (
                        <i className="f5v-cmdk-agent-dot" />
                      ) : (
                        <Compass size={14} />
                      )}
                    </span>
                    <span className="f5v-cmdk-item__label">{item.label}</span>
                    {item.secondary ? (
                      <span className="f5v-cmdk-item__secondary">{item.secondary}</span>
                    ) : null}
                    <span className="f5v-cmdk-item__enter" aria-hidden="true">
                      <CornerDownLeft size={12} />
                    </span>
                  </button>
                </div>
              )
            })
          )}
        </div>

        <footer className="f5v-cmdk-footer" aria-hidden="true">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> {en ? 'Move' : '选择'}
          </span>
          <span>
            <kbd>Enter</kbd> {en ? 'Open' : '直达'}
          </span>
          <span>
            <kbd>Esc</kbd> {en ? 'Close' : '关闭'}
          </span>
        </footer>
      </div>
    </div>
  )
}
