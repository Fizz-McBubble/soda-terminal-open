import { agentCatalog } from '../../application/publicRosterNames'
import { publicAssetCatalog } from '../../application/publicAssetCatalog'
import {
  resolveAgentElement,
  summarizeActiveDiscSets,
} from '../../application/agentElementAtmosphere'
import type { SquadSource } from './squadCard'
import {
  resolveAgentName,
  resolveAttributeLabel,
  resolveDriveDiscSetName,
  resolveDisplayStatLabel,
  resolveSpecialtyLabel,
  resolveWEngineName,
  type AppLocale,
} from '../../i18n'
import type { DiscFact, GoldenWorkbenchData } from '../../features/agentDevelopmentGolden/types'
import type { TeamLoadoutOverviewItem } from '../../pages/teamLoadoutOverviewTypes'

export type ShareSource =
  | SquadSource
  | { kind: 'team'; team: TeamLoadoutOverviewItem }
  | { kind: 'agent'; agent: GoldenWorkbenchData }
  | { kind: 'build'; name: string; discs: DiscFact[]; rank: number; contribution: boolean }

const clean = (s: string | undefined | null) => s?.replace(/\s+/gu, ' ').trim() || ''
const text = (r: Element | undefined | null, s: string) => clean(r?.querySelector(s)?.textContent)
const image = (r: Element | undefined | null, s: string) =>
  r?.querySelector<HTMLImageElement>(s) ?? null
const all = (r: Element, s: string) => Array.from(r.querySelectorAll<HTMLElement>(s))
const catalogAgentById = new Map(publicAssetCatalog.agents.map((agent) => [agent.stableId, agent]))

function resolveAgentMeta(id: string | undefined, name: string, locale: AppLocale) {
  const entry = id ? catalogAgentById.get(id) : undefined
  const element = entry?.attribute ?? resolveAgentElement(id, name)
  const attributeLabel = element ? resolveAttributeLabel(element, locale) : ''
  const specialtyLabel = entry?.specialty ? resolveSpecialtyLabel(entry.specialty, locale) : ''
  return { element, attributeLabel, specialtyLabel }
}

// Only the selected, displayed fields are copied. Never serialize the view model,
// page, account, owner labels, plan names, imported identifiers or diagnostics.
export function teamFacts(root: Element, item: TeamLoadoutOverviewItem, locale: AppLocale) {
  const en = locale === 'en'
  const members = all(root, '[data-team-member-id]').map((row) => {
    const id = row.dataset.teamMemberId
    const reference = item.formedTeamReference?.members.find((m) => m.agentId === id)
    const kit = item.memberEquipment?.find((m) => m.agentId === id)
    const weapon = kit?.suggestedWEngineId
    const name = text(row, 'h3')
    const meta = resolveAgentMeta(id, name, locale)
    return {
      id,
      name,
      element: meta.element,
      specialtyLabel: meta.specialtyLabel,
      portrait: image(row, '.f5v-box-team-member-visual img'),
      role: text(row, '.f5v-box-team-member-role'),
      target: reference
        ? ['M' + reference.mindscape, reference.potential == null ? '' : 'P' + reference.potential]
            .filter(Boolean)
            .join(' · ')
        : '',
      gear: weapon ? resolveWEngineName(weapon, kit.suggestedWEngineLabel, locale) : '',
    }
  })
  if (members.length !== 3 || !members.every((m) => m.name)) throw new Error('Unresolved lineup')
  const boo = root.querySelector<HTMLElement>('.f5v-box-team-bangboo-list .is-selected')
  const steps = all(root, '.f5v-box-team-rotation-summary p').flatMap((row) => {
    const label = text(row, 'strong')
    const body = clean(row.textContent).slice(label.length).trim()
    return label && body ? [{ label, body }] : []
  })
  const conditions = all(root, '.f5v-box-team-rotation-summary li')
    .map((el) => clean(el.textContent))
    .filter(Boolean)
  return {
    members,
    steps: steps.slice(0, 3),
    grade: text(root, '.f5v-box-team-preview__reference'),
    condition: conditions[0],
    saved: item.kind === 'saved',
    boo: {
      id: boo?.dataset.teamBangbooId,
      name: text(boo, '.f5v-box-team-bangboo-identity') || (en ? 'Not selected' : '未选择'),
      detail: [
        boo?.querySelector('.f5v-box-team-mindscape-badge')?.getAttribute('aria-label'),
        text(boo, '.f5v-box-team-bangboo-status'),
      ]
        .filter(Boolean)
        .join(' · '),
      portrait: image(boo, '.f5v-box-team-bangboo-portrait img'),
    },
  }
}

// The comparison uses two column groups with alternate stats. Restore the
// player's row order so ATK and Impact don't get dropped from a six-stat card.
function comparisonRows(root: Element) {
  const columns = all(root, '.comparison-detail .comparison-stat-table > [role="rowgroup"]')
    .slice(0, 2)
    .map((col) => all(col, '[role="row"][data-motion-value-key]'))
  const rows: HTMLElement[] = []
  for (let i = 0; i < Math.max(...columns.map((c) => c.length)); i++) {
    for (const column of columns) if (column[i]) rows.push(column[i]!)
  }
  return rows
}

export function agentFacts(
  root: Element,
  source: Exclude<ShareSource, { kind: 'team' | 'squad' }>,
  locale: AppLocale,
) {
  const en = locale === 'en'
  const agent = source.kind === 'agent' ? source.agent : null
  const current =
    agent?.mode !== 'saved' &&
    (agent?.discSource === '当前已装备' || agent?.discSource === '未关联实体盘')
  let title = en ? 'Equipped' : '当前装备'
  if (source.kind === 'build') title = (en ? 'Build ' : '候选方案 ') + source.rank
  else if (agent?.mode === 'saved' || agent?.discSource === '当前方案')
    title = en ? 'Saved build' : '已存方案'
  else if (agent?.discSource === '仓库候选') title = en ? 'Suggested build' : '仓库候选'
  else if (!current) title = en ? 'Agent profile' : '养成概览'
  const routeAgent = location.pathname.match(/\/development\/(agent-[a-z0-9-]+)/i)?.[1]
  const id =
    source.kind === 'agent'
      ? source.agent.agentId
      : (routeAgent ??
        agentCatalog.find(
          ([key, name]) =>
            name === source.name || resolveAgentName(key, name, locale) === source.name,
        )?.[0])
  const name =
    source.kind === 'agent'
      ? text(root, '#workbench-title') ||
        resolveAgentName(source.agent.agentId, source.agent.name, locale)
      : resolveAgentName(id ?? '', source.name, locale)
  const meta = resolveAgentMeta(id, name, locale)
  const facts = source.kind === 'agent' ? source.agent.discs : source.discs
  const shown =
    source.kind === 'agent' ? all(root, '.panel-snapshot__main-grid > div') : comparisonRows(root)
  const stats = shown
    .flatMap((row) => {
      const key =
        text(row, 'dt') || clean(row.querySelector('strong[role=cell]')?.getAttribute('aria-label'))
      const value = text(row, 'dd, span[role=cell]:last-child')
      return key && value && value !== '—' ? [{ key, value }] : []
    })
    .slice(0, 6)
  const stage =
    agent && current
      ? [
          'Lv. ' + agent.level,
          'M' + agent.mindscape,
          agent.supportsPotential ? 'P' + (agent.potential ?? '?') : '',
        ]
          .filter(Boolean)
          .join(' · ')
      : ''
  const engine = agent && current ? text(root, '.current-engine-plan__actual b') : ''
  const rows = Array.from({ length: 6 }, (_, i) => {
    const disk = facts.find((d) => d.slot === i + 1)
    if (!disk) return null
    const label = (raw: string) => (en ? resolveDisplayStatLabel(raw, { locale }) : raw)
    return {
      name: disk.visual?.entityId
        ? resolveDriveDiscSetName(disk.visual.entityId, disk.set, locale)
        : disk.set,
      level: disk.level,
      main: label(disk.main),
      value: disk.mainValue,
      subs: disk.subs
        .slice(0, 4)
        .filter((s) => s.value && s.value !== '—')
        .map((s) => ({ name: label(s.name), value: s.value, hits: s.hits })),
    }
  })
  const activeSets = summarizeActiveDiscSets(facts).map((set) => ({
    count: set.count,
    name: set.entityId ? resolveDriveDiscSetName(set.entityId, set.name, locale) : set.name,
  }))
  return {
    id,
    name,
    element: meta.element,
    attributeLabel: meta.attributeLabel,
    specialtyLabel: meta.specialtyLabel,
    title,
    stage,
    stats,
    rows,
    activeSets,
    engine,
    engineInfo: engine ? text(root, '.current-engine-plan__actual small') : '',
    portrait: image(root, 'img.agent-art, .agent-art img'),
    contribution: source.kind === 'build' && source.contribution,
    panelTitle: text(root, '#panel-snapshot-title'),
  }
}

// Use the same localized build direction and visible set variant as the workbench.
export function guideFacts(root: Element, locale: 'zh-CN' | 'en' = 'zh-CN') {
  const pairs = (selector: string, left: string, right: string) =>
    all(root, selector).flatMap((item) => {
      const key = text(item, left)
      const value = text(item, right)
      return key && value ? [{ key, value }] : []
    })
  const group = root.querySelector('.disc-guide__groups > div:not([hidden])')
  const combo = group?.querySelector('.disc-guide__composite-option')
  const priorities = all(root, '.skill-comparison__target > div > span').flatMap((item) => {
    const key = text(item, 'small')
    const b = item.querySelector('b') as HTMLElement | null
    const value = clean(b?.dataset.targetLevel || b?.textContent)
    const numeric = Number.parseInt(value, 10)
    const featured =
      item.classList.contains('is-priority') ||
      item.hasAttribute('data-priority') ||
      (Number.isFinite(numeric) && (numeric >= 11 || (/核心|core/i.test(key) && numeric >= 6)))
    return key && value ? [{ key, value, featured }] : []
  })
  const statTargets = pairs('.panel-graduation-targets__item', 'small', 'b')
  const directionTarget = text(root, '.panel-graduation-targets__direction')
  return {
    primary: text(group, '.disc-guide__primary-heading strong'),
    pairs:
      combo || group
        ? all(combo ?? group!, '.disc-guide__secondary-heading b')
            .map((item) => clean(item.textContent))
            .slice(0, 3)
        : [],
    condition: text(group, '.disc-guide__group-condition'),
    priorities,
    targets: statTargets.length
      ? statTargets
      : directionTarget
        ? [
            {
              key:
                text(root, '.panel-graduation-targets__kind') ||
                (locale === 'en' ? 'Target' : '目标'),
              value: directionTarget,
            },
          ]
        : [],
    mains: pairs('.loadout-main-stat-priority > div', 'dt', 'dd'),
    targetScope: [
      text(root, '.panel-graduation-targets .build-goal-switch [aria-pressed=true]'),
      text(root, '.panel-graduation-targets__kind'),
    ]
      .filter(Boolean)
      .join(' · '),
    options: pairs('.current-engine-plan__options li', 'small', 'b'),
    recommended: all(root, '.current-engine-plan__options li b').map((item) =>
      clean(item.textContent),
    ),
  }
}
