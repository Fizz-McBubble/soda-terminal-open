import { preferenceOf, memberPreference, type DiscPreference } from '../../accounts/discPreference'
import { generatedBuildName } from '../../i18n/generatedBuildName'
import { preflightAccountBackup, preflightVaultBackup } from '../../accounts/backupPreflight'
import { vaultBackupFormat, type AccountBackup } from '../../accounts/backupSchemas'
import { publicAssetCatalog } from '../../application/publicAssetCatalog'
import { type AppLocale, resolveEntityName, resolveStatLabel } from '../../i18n'
import { displayDiscMainValue, formatDiscStatValue } from '../../pages/publicDiscFacts'

export function readBackup(data: unknown) {
  if (data && typeof data === 'object' && 'format' in data && data.format === vaultBackupFormat)
    return preflightVaultBackup(data).backup?.accounts
  const backup = preflightAccountBackup(data).backup
  return backup ? [backup] : undefined
}

const catalog = new Map(
  [
    ...publicAssetCatalog.agents,
    ...publicAssetCatalog.wengines,
    ...publicAssetCatalog.bangboos,
    ...publicAssetCatalog.driveDiscSets,
  ].map((item) => [item.stableId, item]),
)
const enginesByName = new Map(
  publicAssetCatalog.wengines.map((item) => [item.playerName, item.stableId]),
)
type Roster = NonNullable<AccountBackup['data']['roster']>
type Agent = Roster['agents'][number]
type Disc = AccountBackup['data']['driveDiscs'][number]
type Plan = AccountBackup['data']['planningDrafts'][number]
type Boo = Roster['bangboos'][number]
type Engine = NonNullable<Roster['wEngines']>[number]
type Item =
  | { type: 'agents'; agent: Agent; engine?: Engine }
  | { type: 'engines'; engine: Engine }
  | { type: 'discs'; disc: Disc }
  | { type: 'plans'; plan: Plan }
  | { type: 'bangboos'; boo: Boo }
export type PreferenceRow = { label: string; value: string }
export type Entry = Item & {
  choices: { agentId: string; rows: PreferenceRow[] }[]
  key: string
  title: string
  note: string
  meta: string
  icon?: string
  search: string
}
export type Category = Entry['type']

export function indexBackup(data: import('./localAssets').Assets, locale: AppLocale) {
  const en = locale === 'en'
  const missing = en ? 'Not recorded' : '未记录'
  const name = (id: string) => {
    const item = catalog.get(id)
    return item ? resolveEntityName(item.entityType, id, item.playerName, locale) : id
  }
  const stat = (key: Disc['mainStat']) => resolveStatLabel(key, { locale })
  const discMap = new Map(data.driveDiscs.map((d) => [d.id, d]))
  const agents = (data.roster?.agents ?? [])
    .filter((a) => a.owned)
    .sort((a, b) => b.level - a.level)
  const engines = data.roster?.wEngines ?? []
  const byCopy = new Map(engines.flatMap((e) => (e.copyId ? [[e.copyId, e] as const] : [])))
  const equippedBy = new Map<string, string[]>()
  for (const a of agents)
    for (const id of a.equippedDiscIds ?? []) {
      const owners = equippedBy.get(id) ?? []
      owners.push(name(a.agentId))
      equippedBy.set(id, owners)
    }
  const slot = (disc: Disc) => (en ? 'Slot ' + disc.slot : disc.slot + ' 号位')
  const main = (disc: Disc) => {
    const value = displayDiscMainValue(disc)
    return stat(disc.mainStat) + (value === '数值未知' ? '' : ' ' + value)
  }
  const subs = (disc: Disc) =>
    disc.subStats.map((s) => ({
      label: stat(s.stat),
      upgrades: s.upgrades,
      value: formatDiscStatValue(s.stat, s.value),
    }))
  const rank = (level?: number | null, refinement?: number | null) =>
    [
      level != null ? 'Lv. ' + level : null,
      refinement ? (en ? 'P' + refinement : refinement + ' 阶') : null,
    ]
      .filter(Boolean)
      .join(' · ')
  const entries: Record<Category, Entry[]> = {
    agents: [],
    discs: [],
    engines: [],
    bangboos: [],
    plans: [],
  }
  // Only show the conditions saved with this entry. Team members must never
  // inherit a later personal goal or another member's actual equipment.
  function choicesFor(item: Item) {
    const saved = (agentId: string, fit?: DiscPreference) => {
      if (!fit) return []
      const rows: PreferenceRow[] = []
      const { sets, secondarySetIds, mainStats } = fit
      const either = (values: string[]) => values.join(en ? ' or ' : ' 或 ')
      if (sets?.length === 3) {
        rows.push({ label: '2+2+2', value: sets.map(name).join(' + ') })
      } else if (sets?.length) {
        const alternatives = sets.length === 2 ? [sets[1]] : (secondarySetIds ?? [])
        rows.push({ label: en ? '4-piece' : '四件套', value: name(sets[0]) })
        rows.push({
          label: en ? '2-piece' : '两件套',
          value: alternatives.length
            ? either(alternatives.map(name))
            : en
              ? 'Any other set'
              : '其余套装任选',
        })
      }
      for (const n of ['4', '5', '6'] as const) {
        const stats = mainStats?.[n]
        if (stats?.length)
          rows.push({ label: en ? 'Slot ' + n : n + ' 号位', value: either(stats.map(stat)) })
      }
      return rows.length ? [{ agentId, rows }] : []
    }
    if (item.type === 'agents')
      return saved(item.agent.agentId, preferenceOf(item.agent.discSetGoal))
    if (item.type !== 'plans') return []
    const { plan } = item
    if (plan.kind === 'agent' && plan.selection.agentIds.length === 1)
      return saved(
        plan.selection.agentIds[0]!,
        plan.solutionContext?.comparisonParameters?.warehouseFit,
      )
    if (plan.kind !== 'team') return []
    if (plan.teamPortfolioSnapshot) {
      const byTeam = plan.teamPortfolioBuildIntent?.equipmentParametersByCandidateId
      return plan.teamPortfolioSnapshot.executions.flatMap((team) =>
        (team.deploymentOrder ?? team.memberIds).flatMap((id) =>
          saved(id, memberPreference(byTeam?.[team.candidateId]?.discFit, id)),
        ),
      )
    }
    return plan.selection.agentIds.flatMap((id) =>
      saved(id, memberPreference(plan.teamEquipmentParameters?.discFit, id)),
    )
  }
  const add = (
    item: Item,
    title: string,
    note: string,
    meta: string,
    icon?: string,
    extra = '',
  ) => {
    const group = entries[item.type]
    const choices = choicesFor(item)
    group.push({
      choices,
      ...item,
      title,
      note,
      meta,
      icon,
      key: item.type + group.length,
      search: [
        title,
        note,
        meta,
        extra,
        ...choices.flatMap((c) => c.rows.map((row) => row.value)),
        icon && catalog.get(icon)?.playerName,
      ]
        .join(' ')
        .toLocaleLowerCase(),
    })
  }
  for (const agent of agents) {
    const engine =
      (agent.wEngineCopyId ? byCopy.get(agent.wEngineCopyId) : undefined) ??
      engines.find((e) => e.equippedAgentId === agent.agentId)
    const engineName = agent.wEngineDetails?.name || agent.wEngine
    const id = engine?.engineId ?? agent.wEngineDetails?.id ?? enginesByName.get(engineName)
    const note = id
      ? name(id)
      : !engineName || /^(未录入|未设置|未装备|未知)$/.test(engineName)
        ? en
          ? 'No W-Engine recorded'
          : '未记录音擎'
        : engineName
    add(
      { type: 'agents', agent, engine },
      name(agent.agentId),
      note,
      'Lv. ' + agent.level + ' · ' + (en ? 'M' + agent.mindscape : agent.mindscape + ' 影'),
      agent.agentId,
      (agent.equippedDiscIds ?? []).map((id) => name(discMap.get(id)?.setId ?? '')).join(' '),
    )
  }
  for (const disc of data.driveDiscs)
    add(
      { type: 'discs', disc },
      name(disc.setId),
      main(disc),
      [disc.rarity, slot(disc), '+' + disc.level].filter(Boolean).join(' · '),
      disc.setId,
      [...subs(disc).map((s) => s.label), ...(equippedBy.get(disc.id) ?? []), ...disc.tags].join(
        ' ',
      ),
    )
  for (const engine of engines) {
    const owner =
      engine.equippedAgentId ??
      (engine.copyId ? agents.find((a) => a.wEngineCopyId === engine.copyId)?.agentId : null)
    // The PC catalog contains auto-filled entries even on empty accounts.
    if (!owner && engine.manualSource === 'manual_initial_default' && !engine.refinementManuallySet)
      continue
    add(
      { type: 'engines', engine },
      name(engine.engineId),
      owner ? name(owner) : en ? 'No assignment recorded' : '未记录装备人',
      rank(engine.level, engine.refinement),
      engine.engineId,
    )
  }
  for (const boo of data.roster?.bangboos ?? [])
    if (boo.owned)
      add(
        { type: 'bangboos', boo },
        name(boo.bangbooId),
        boo.stars != null ? boo.stars + ' ★' : missing,
        rank(boo.level),
        boo.bangbooId,
      )
  for (const plan of [...data.planningDrafts].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  )) {
    const members =
      plan.teamPortfolioSnapshot?.executions.flatMap((e) => e.deploymentOrder ?? e.memberIds) ??
      plan.teamExecutionSnapshot?.deploymentOrder ??
      plan.selection.agentIds
    const generated =
      en &&
      !plan.teamPortfolioSnapshot &&
      generatedBuildName(
        plan.name,
        members.map((id) => [catalog.get(id)?.playerName ?? id, name(id)]),
      )
    add(
      { type: 'plans', plan },
      generated ? (members.length === 1 ? 'Agent Build' : 'Team Loadout') : plan.name,
      members.map(name).join(' · '),
      plan.state === 'draft' ? (en ? 'Draft' : '草稿') : en ? 'Saved' : '已保存',
      members[0],
      [plan.name, plan.selection.bangbooId ? name(plan.selection.bangbooId) : ''].join(' '),
    )
  }
  return { entries, discMap, equippedBy, catalog, name, slot, stat, main, subs, rank, missing, en }
}
export type Index = ReturnType<typeof indexBackup>
