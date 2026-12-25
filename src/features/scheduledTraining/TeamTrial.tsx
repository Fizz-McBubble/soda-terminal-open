import { useLayoutEffect, useMemo, type RefObject } from 'react'
import { discRevision, type TrialChoices, type TrialPlacement } from './scheduledPlan'
import { useLiveQuery } from 'dexie-react-hooks'
import { getActiveAccount } from '../../accounts/repository'
import { loadCoreWarehouseForAccount } from '../../accounts/coreWarehouse'
import { preferenceKey, type DiscPreference } from '../../accounts/discPreference'
import type { DriveDisc } from '../../domain/schemas'
import { resolveEntityName, resolveStatLabel } from '../../i18n/entityDictionary'
import { displayDiscMainValue, formatDiscStatValue } from '../../pages/publicDiscFacts'
import { publicAssetCatalog } from '../../application/publicAssetCatalog'
import { WarehouseFitControls } from '../agentDevelopmentGolden/WarehouseFitControls'
import type { Assets } from '../backupReader/localAssets'
import type { ScheduledAgent } from './scheduledAgents'
import { fitTrial, trialInventory, trialPresets, type TrialMember } from './teamTrialFit'
import { getTrainingSource } from './trainingBudget'
import './teamTrial.css'

export type TrialProps = {
  agent: ScheduledAgent
  en: boolean
  backup?: Assets
  accountId: string | null
  active: boolean
  choices: TrialChoices
  update: (next: TrialChoices) => void
  previous?: TrialPlacement[]
  snapshotRef: RefObject<{ choices: TrialChoices; placements: TrialPlacement[] } | null>
}

const names = new Map(
  [
    ...publicAssetCatalog.agents,
    ...publicAssetCatalog.wengines,
    ...publicAssetCatalog.driveDiscSets,
  ].map((item) => [item.stableId, item]),
)
const empty: DiscPreference = {}
export function TeamTrial({
  agent,
  en,
  backup,
  accountId,
  active,
  choices,
  update,
  previous,
  snapshotRef,
}: TrialProps) {
  const locale = en ? 'en' : 'zh-CN'
  const source = getTrainingSource(agent)
  const presets = useMemo(() => trialPresets(agent), [agent])
  const idle = choices.idleOnly
  function change(i: number, member: TrialChoices['members'][number], idleOnly = idle) {
    const next: TrialChoices['members'] = [...choices.members]
    next[i] = member
    update({ members: next, idleOnly })
  }
  const live = useLiveQuery(async () => {
    if (backup || !active || !accountId) return null
    try {
      const current = await getActiveAccount()
      if (!current || current.id !== accountId) return null
      return await loadCoreWarehouseForAccount(current)
    } catch {
      return null
    }
  }, [backup, accountId, active])
  const data = useMemo(
    () =>
      backup
        ? trialInventory({ roster: backup.roster, discs: backup.driveDiscs })
        : live && live.accountId === accountId
          ? trialInventory(live)
          : null,
    [accountId, backup, live],
  )
  const counts = useMemo(() => {
    const byEngine = new Map<string, number>()
    for (const row of data?.engines ?? [])
      byEngine.set(row.engineId, (byEngine.get(row.engineId) ?? 0) + 1)
    return byEngine
  }, [data])
  const members: TrialMember[] = useMemo(
    () =>
      choices.members.map(({ agentId, preference, engine }, i) => ({
        agentId,
        preference: preference ?? (i === 0 ? presets[0] : undefined) ?? empty,
        ...engine,
      })),
    [choices, presets],
  )
  const result = useMemo(
    () => (active && data ? fitTrial(agent, members, data, idle) : null),
    [agent, members, data, idle, active],
  )
  useLayoutEffect(() => {
    if (!active || !data || !result) return
    const placements =
      result.kind === 'ready'
        ? result.selected.flatMap(({ agentId, discs }) =>
            discs.map(({ disc }) => ({
              agentId,
              slot: disc.slot,
              id: disc.id,
              facts: discRevision(disc),
              level: disc.level,
              wearer: data.wearers.get(disc.id),
            })),
          )
        : []
    snapshotRef.current = { choices, placements }
  }, [choices, active, data, result, snapshotRef])
  function name(id?: string) {
    if (id === agent.stableId) return en ? agent.englishName : agent.displayName
    const item = id && names.get(id)
    return item
      ? resolveEntityName(item.entityType, item.stableId, item.playerName, locale)
      : en
        ? 'Unknown'
        : '未确认'
  }
  if (!active) return null
  if (!source || !data || !result)
    return (
      <p className="scheduled-training__wait" role="status">
        {!source
          ? en
            ? 'Updated data is awaiting review.'
            : '资料变动，等待核对。'
          : live === undefined
            ? en
              ? 'Checking inventory…'
              : '正在读取仓库…'
            : en
              ? 'Check your active account and reopen the preview.'
              : '请核对当前账户后重新打开试配。'}
      </p>
    )
  const wearLabel = (id?: string) => (id ? name(id) : en ? 'Idle' : '闲置')
  const changed = (previous ?? []).flatMap((row) => {
    const disc = data.pool.find((d) => d.id === row.id)
    const owner = data.wearers.get(row.id)
    const changes: string[] = []
    if (!disc) changes.push(en ? 'Unavailable' : '原盘不可用')
    else {
      if (row.level !== disc.level) changes.push('+' + row.level + ' → +' + disc.level)
      else if (row.facts !== discRevision(disc))
        changes.push(en ? 'Stats or set changed' : '词条或套装已变')
      if (row.wearer !== owner) changes.push(wearLabel(row.wearer) + ' → ' + wearLabel(owner))
    }
    if (!changes.length) return []
    return [
      [name(row.agentId), en ? 'Slot ' + row.slot : row.slot + ' 号位', ...changes].join(' · '),
    ]
  })
  function setSummary(choice: DiscPreference) {
    if (!choice.sets) return
    const parts = choice.sets.map(
      (s, i) => name(s) + ' ×' + (i === 0 && choice.sets?.length !== 3 ? 4 : 2),
    )
    if (choice.sets.length === 1)
      parts.push((choice.secondarySetIds?.map(name).join(' / ') ?? (en ? 'Auto' : '自动')) + ' ×2')
    return parts.join(' + ')
  }
  const stat = (key: DriveDisc['mainStat']) => resolveStatLabel(key, { locale })
  const worn = (owner: string | undefined, id: string) =>
    !owner
      ? en
        ? 'Idle'
        : '闲置'
      : owner === id
        ? en
          ? 'Equipped'
          : '原装'
        : (en ? 'Borrow from ' : '借自') + name(owner)
  function shortageText() {
    if (result?.kind !== 'shortage') return ''
    const gap = result.shortage
    const target =
      gap.kind === 'slot' ? (en ? 'Slot ' + gap.slot : gap.slot + ' 号位') : name(gap.setId)
    const who = gap.agentIds.map(name).join(en ? ', ' : '、')
    return en
      ? who +
          ' · ' +
          target +
          ' needs ' +
          gap.required +
          (gap.required === 1 ? ' matching Disc, ' : ' matching Discs, ') +
          gap.available +
          ' available.'
      : who +
          ' · ' +
          target +
          '需 ' +
          gap.required +
          ' 张，符合条件的有 ' +
          gap.available +
          ' 张，还差 ' +
          (gap.required - gap.available) +
          ' 张。'
  }
  const status =
    result.kind === 'members'
      ? data.agents.length < 2
        ? en
          ? 'Two owned teammates are required.'
          : '仓库中需要两名已拥有的队友。'
        : en
          ? 'Choose two owned teammates.'
          : '选择两名已拥有的队友。'
      : result.kind === 'engine'
        ? en
          ? 'Choose a different W-Engine. A copy is missing or already in use.'
          : '请重选音擎，当前副本已缺失或重复使用。'
        : result.kind === 'incomplete'
          ? en
            ? 'Search limit reached. Availability is still unknown.'
            : '本次搜索未完成，暂时无法判断能否配齐。'
          : result.kind === 'conditions'
            ? en
              ? 'No matching assignment. Check your set and main stat selections.'
              : '当前条件无法同时满足，请核对套装和主词条。'
            : result.kind === 'shortage'
              ? shortageText()
              : en
                ? 'All 18 slots covered · One possible setup below'
                : '18 个盘位可配齐 · 以下是一种可用搭配'
  return (
    <div className="trial">
      <div className="trial-status" role="status" data-complete={result.kind === 'ready'}>
        {status}
      </div>
      <div className="scheduled-training__body trial-scroll">
        {changed.length > 0 && (
          <details className="trial-changes">
            <summary>
              {en
                ? 'Saved Discs changed · ' + changed.length + ' slots checked again'
                : '原盘有变化 · 已重新核对 ' + changed.length + ' 个盘位'}
            </summary>
            {changed.map((row) => (
              <p key={row}>{row}</p>
            ))}
          </details>
        )}
        <p>
          {en
            ? 'Pre-release · Checks eligible S-Rank Discs only. Gear and saved plans stay unchanged.'
            : '预载条件可能调整。仅核对可用 S 级盘，装备和已存方案保持不变。'}
        </p>
        <div className="trial-grid">
          {members.map(({ agentId, preference, copyId }, i) => {
            const person = i === 0 ? agent : data.agents.find((a) => a.stableId === agentId)
            const slotName = i === 0 ? name(agentId) : en ? 'Teammate ' + i : '队友 ' + i
            const available = data.engines.filter(
              (e) => person?.specialty && e.engine.specialty === person.specialty,
            )
            const selectedMember = choices.members[i]!
            const choice = available.find(
              (e) => e.copyId === copyId && e.engineId === selectedMember.engine?.engineId,
            )
            const preset = presets.findIndex((p) => preferenceKey(p) === preferenceKey(preference))
            return (
              <section key={i} aria-label={slotName}>
                {i === 0 ? (
                  <h3>
                    {name(agentId)}
                    <small>{en ? 'Upcoming' : '即将登场'}</small>
                  </h3>
                ) : (
                  <select
                    className="trial-agent"
                    aria-label={slotName}
                    value={agentId}
                    onChange={(e) => change(i, { agentId: e.target.value })}
                  >
                    <option value="">{(en ? 'Select ' : '选择') + slotName}</option>
                    {agentId && !person && (
                      <option value={agentId}>
                        {en ? 'Re-select teammate' : '队友已变更，请重选'}
                      </option>
                    )}
                    {data.agents.map((a) => (
                      <option
                        key={a.stableId}
                        value={a.stableId}
                        disabled={members.some((m, j) => i !== j && m.agentId === a.stableId)}
                      >
                        {name(a.stableId)}
                      </option>
                    ))}
                  </select>
                )}
                {!person ? (
                  <p className="trial-empty">
                    {en ? 'Choose an Agent to check their gear.' : '选好队友后即可核对装备。'}
                  </p>
                ) : (
                  <>
                    <label className="trial-gear">
                      {en ? 'W-Engine · optional' : '音擎 · 可选'}
                      <select
                        value={copyId ?? ''}
                        onChange={(e) => {
                          const item = available.find((x) => x.copyId === e.target.value)
                          change(i, {
                            ...selectedMember,
                            engine: item
                              ? { copyId: item.copyId, engineId: item.engineId }
                              : undefined,
                          })
                        }}
                      >
                        <option value="">
                          {available.length
                            ? en
                              ? 'No selection'
                              : '暂不选择'
                            : en
                              ? 'No matching copies'
                              : '暂无适配副本'}
                        </option>
                        {copyId && !choice && (
                          <option value={copyId}>{en ? 'Unavailable' : '副本不可用'}</option>
                        )}
                        {available
                          .filter((e) => e.copyId !== copyId || !!choice)
                          .map((e, n) => (
                            <option
                              key={e.copyId}
                              value={e.copyId}
                              disabled={members.some((m, j) => i !== j && m.copyId === e.copyId)}
                            >
                              {name(e.engineId)} · Lv.{e.level} ·{' '}
                              {en ? 'P' + e.refinement : e.refinement + '阶'} ·{' '}
                              {worn(e.wearer, agentId)}
                              {(counts.get(e.engineId) ?? 0) > 1 ? ' #' + (n + 1) : ''}
                            </option>
                          ))}
                      </select>
                    </label>
                    {en && choice && choice.wearer && choice.wearer !== agentId && (
                      <p className="trial-sets">
                        {name(choice.engineId)} · {worn(choice.wearer, agentId)}
                      </p>
                    )}
                    {i === 0 && presets.length > 0 ? (
                      <>
                        <label className="trial-gear">
                          {en ? 'Suggested sets · provisional' : '预载套装参考'}
                          <select
                            value={preset}
                            onChange={(e) =>
                              change(i, {
                                ...selectedMember,
                                preference: presets[Number(e.target.value)] ?? empty,
                              })
                            }
                          >
                            {preset < 0 && (
                              <option disabled value={-1}>
                                {en ? 'Custom' : '自定义'}
                              </option>
                            )}
                            {presets.map((p, j) => (
                              <option key={j} value={j}>
                                {setSummary(p)}
                              </option>
                            ))}
                          </select>
                        </label>
                        {(preset < 0 || en) && (
                          <p className="trial-sets">
                            {setSummary(preference) ?? (en ? 'No set restrictions' : '不限套装')}
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="trial-sets">
                        {setSummary(preference) ?? (en ? 'No set restrictions' : '不限套装')}
                      </p>
                    )}
                    <div className="team-disc-fit">
                      <WarehouseFitControls
                        key={agentId}
                        agentId={agentId}
                        team
                        disabled={false}
                        value={{ ...preference, idleOnly: idle }}
                        change={({ idleOnly, ...fit }) => {
                          change(i, { ...selectedMember, preference: fit }, idleOnly)
                        }}
                      />
                    </div>
                    <p className="trial-choices">
                      {[4, 5, 6]
                        .flatMap((slot) => {
                          const stats = preference.mainStats?.[String(slot) as '4' | '5' | '6']
                          return stats?.length ? [slot + ' · ' + stats.map(stat).join(' / ')] : []
                        })
                        .join(en ? ', ' : '，') || (en ? 'Any legal main stats' : '不限主词条')}
                    </p>
                  </>
                )}
              </section>
            )
          })}
        </div>
        {result.kind === 'ready' && (
          <div className="trial-grid trial-results">
            {members.map(({ agentId }) => {
              const selected = result.selected.find((row) => row.agentId === agentId)
              if (!selected) return null
              const loans = selected.discs.filter(
                ({ disc }) => data.wearers.has(disc.id) && data.wearers.get(disc.id) !== agentId,
              ).length
              return (
                <section key={agentId} aria-label={name(agentId) + (en ? ' · Discs' : ' · 驱动盘')}>
                  <h4>
                    {name(agentId)}
                    <small>
                      {loans
                        ? en
                          ? loans + ' borrowed'
                          : '需借 ' + loans + ' 张'
                        : en
                          ? 'No borrowing'
                          : '无需借盘'}
                    </small>
                  </h4>
                  <ol className="trial-slots">
                    {selected.discs.map(({ disc }) => (
                      <TrialDisc
                        key={disc.id}
                        disc={disc}
                        set={name(disc.setId)}
                        owner={worn(data.wearers.get(disc.id), agentId)}
                        borrow={data.wearers.has(disc.id) && data.wearers.get(disc.id) !== agentId}
                        stat={stat}
                      />
                    ))}
                  </ol>
                </section>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

function TrialDisc({
  disc,
  set,
  owner,
  borrow,
  stat,
}: {
  disc: DriveDisc
  set: string
  owner: string
  borrow: boolean
  stat: (k: DriveDisc['mainStat']) => string
}) {
  return (
    <li>
      <details>
        <summary>
          <span>{disc.slot}</span>
          <div>
            <strong>
              {set} +{disc.level}
            </strong>
            <small>
              {stat(disc.mainStat)} {displayDiscMainValue(disc)}
            </small>
            <small className={borrow ? 'trial-borrow' : ''}>{owner}</small>
          </div>
        </summary>
        {disc.subStats.map((s) => (
          <p key={s.stat}>
            {stat(s.stat)} {formatDiscStatValue(s.stat, s.value)}
          </p>
        ))}
      </details>
    </li>
  )
}
