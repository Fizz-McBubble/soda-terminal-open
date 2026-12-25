import { GameRank } from '../../components/GameRank'
import type { Entry, Index } from './backupIndex'
import { VisualEntityImage } from '../../components/VisualEntityImage'

export function Portrait({ index, entry }: { index: Index; entry: Entry }) {
  const id = entry.icon
  const item = id ? index.catalog.get(id) : undefined
  // A set icon and a plan's lead Agent do not describe the grade of a disc or team.
  const rarity =
    entry.type === 'discs' ? entry.disc.rarity : entry.type === 'plans' ? undefined : item?.rarity
  // Compact asset identities reuse the same square portraits as desktop account details.
  const slot =
    item?.entityType === 'agent'
      ? 'agent.square-avatar'
      : item?.entityType === 'wengine'
        ? 'wengine.catalog-card'
        : item?.entityType === 'bangboo'
          ? 'bangboo.catalog-card'
          : 'drive-disc-set.icon'
  return (
    <span className="br-avatar" aria-hidden="true" data-rarity={rarity}>
      <b>{item ? index.name(item.stableId).slice(0, 1) : '—'}</b>
      {item && (
        <VisualEntityImage
          entityType={item.entityType}
          entityId={item.stableId}
          slotId={slot}
          consumer={item.entityType === 'agent' ? 'assets.editor' : 'assets.catalog'}
          name={index.name(item.stableId)}
          compactFallback
        />
      )}
      {(rarity === 'S' || rarity === 'A') && (
        <span className="br-grade">
          <GameRank rank={rarity} />
        </span>
      )}
    </span>
  )
}

function DiscFacts({
  index,
  disc,
}: {
  index: Index
  disc: Extract<Entry, { type: 'discs' }>['disc']
}) {
  return (
    <dl className="br-stats">
      <div>
        <dt>{index.en ? 'Main stat' : '主词条'}</dt>
        <dd>{index.main(disc)}</dd>
      </div>
      {index.subs(disc).map(({ label, value, upgrades }, i) => (
        <div key={i}>
          <dt>
            {label}
            {upgrades > 0 && <em>+{upgrades}</em>}
          </dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function DiscList({ index, ids }: { index: Index; ids?: string[] | null }) {
  const { discMap, en, name, slot, main } = index
  if (!ids?.length) return <p>{en ? 'No discs recorded.' : '没有驱动盘记录。'}</p>
  return (
    <div className="br-slots">
      {[...ids]
        .sort((a, b) => (discMap.get(a)?.slot ?? 7) - (discMap.get(b)?.slot ?? 7))
        .map((id, i) => {
          const disc = discMap.get(id)
          if (!disc) return <p key={i}>{en ? 'Disc no longer in inventory' : '此盘已不在仓库'}</p>
          return (
            <details key={i}>
              <summary>
                <span>{slot(disc)}</span>
                <strong>{name(disc.setId)}</strong>
                <b>+{disc.level}</b>
                <small>{main(disc)}</small>
              </summary>
              <DiscFacts index={index} disc={disc} />
            </details>
          )
        })}
    </div>
  )
}

function SavedChoices({ entry, index }: { entry: Entry; index: Index }) {
  if (!entry.choices.length) return null
  const en = index.en
  return (
    <details className="br-choices">
      <summary>
        {entry.type === 'agents'
          ? en
            ? 'Personal Disc targets'
            : '个人留盘条件'
          : en
            ? 'Saved Disc preferences'
            : '保存时的选盘条件'}
      </summary>
      {entry.choices.map(({ agentId, rows }) => (
        <div key={agentId}>
          {entry.type === 'plans' && <h3>{index.name(agentId)}</h3>}
          <dl>
            {rows.map(({ label, value }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </details>
  )
}
function Details({ entry, index }: { entry: Entry; index: Index }) {
  const { en, name, rank, missing } = index
  if (entry.type === 'agents') {
    const { agent, engine } = entry
    const skills = agent.skillLevels
    const labels = en
      ? ['Basic', 'Dodge', 'Assist', 'Special', 'Chain', 'Core']
      : ['普攻', '闪避', '支援', '特殊技', '连携', '核心技']
    return (
      <>
        <h3>{en ? 'W-Engine' : '音擎'}</h3>
        <div className="br-pair">
          <strong>{entry.note}</strong>
          <span>
            {rank(
              engine?.level ?? agent.wEngineDetails?.level,
              engine?.refinement ?? agent.wEngineDetails?.refinement ?? agent.refinement,
            )}
          </span>
        </div>
        {skills && Object.values(skills).some((value) => value != null) && (
          <>
            <h3>{en ? 'Skills' : '技能等级'}</h3>
            <dl className="br-skills">
              {[
                skills.basic,
                skills.dodge,
                skills.assist,
                skills.special,
                skills.chain,
                skills.core,
              ].map((value, i) => (
                <div key={i}>
                  <dt>{labels[i]}</dt>
                  <dd>{value ?? '—'}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
        <h3>
          {en ? 'Drive Discs' : '驱动盘'}{' '}
          {agent.equippedDiscIds?.length ? ' · ' + agent.equippedDiscIds.length + '/6' : ''}
        </h3>
        <SavedChoices entry={entry} index={index} />
        <DiscList index={index} ids={agent.equippedDiscIds} />
      </>
    )
  }
  if (entry.type === 'discs')
    return (
      <>
        <DiscFacts index={index} disc={entry.disc} />
        <h3>{en ? 'Equipped by' : '当前装备'}</h3>
        <p>{index.equippedBy.get(entry.disc.id)?.join(' · ') ?? missing}</p>
        {entry.disc.tags.length > 0 && <p>{entry.disc.tags.join(' · ')}</p>}
      </>
    )
  if (entry.type === 'engines')
    return (
      <>
        <h3>{en ? 'Equipped by' : '当前装备'}</h3>
        <p>{entry.note}</p>
        {entry.engine.manualSource === 'manual_initial_default' && (
          <p>{en ? 'Catalog defaults may apply to this entry.' : '该条目含图鉴默认值。'}</p>
        )}
      </>
    )
  if (entry.type === 'bangboos')
    return (
      <dl className="br-stats">
        {[
          [en ? 'Stars' : '星级', entry.boo.stars],
          [en ? 'Skill level' : '技能等级', entry.boo.skillLevel],
          [en ? 'Additional ability' : '额外能力', entry.boo.additionalAbilityLevel],
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v ?? missing}</dd>
          </div>
        ))}
      </dl>
    )
  const { plan } = entry
  const { notes, ...directions } = plan.manualOverrides
  const recorded = Object.values(directions).filter(Boolean)
  const teams =
    plan.teamPortfolioSnapshot?.executions ??
    (plan.teamExecutionSnapshot ? [plan.teamExecutionSnapshot] : [])
  return (
    <>
      <p>
        {new Date(plan.updatedAt).toLocaleDateString(en ? 'en' : 'zh-CN')} ·{' '}
        {en ? 'Saved snapshot' : '方案记录'}
      </p>
      <SavedChoices entry={entry} index={index} />
      {teams.length ? (
        teams.map((team, n) => (
          <section key={n}>
            <h3>
              {en ? 'Team ' : '队伍 '}
              {n + 1}
              {team.bangbooId ? ' · ' + name(team.bangbooId) : ''}
            </h3>
            {(team.deploymentOrder ?? team.memberIds).map((id) => {
              const suggested = team.members.find((row) => row.agentId === id)?.suggested
              const e = suggested?.wEngine
              return (
                <div className="br-member" key={id}>
                  <strong>{name(id)}</strong>
                  <p>
                    {e
                      ? [name(e.engineId), rank(e.level, e.refinement)].filter(Boolean).join(' · ')
                      : missing}
                  </p>
                  <DiscList index={index} ids={suggested?.discIds} />
                </div>
              )
            })}
          </section>
        ))
      ) : (
        <>
          <p>{entry.note}</p>
          {plan.selection.bangbooId && <p>{name(plan.selection.bangbooId)}</p>}
          {!!plan.warehouseRefs.length && <DiscList index={index} ids={plan.warehouseRefs} />}
        </>
      )}
      {notes && <p>{notes}</p>}
      {recorded.length > 0 && (
        <details className="br-recorded-directions">
          <summary>{en ? 'Saved guidance · original text' : '保存时的参考原文'}</summary>
          {plan.kind === 'team' && (
            <p>
              {en
                ? 'This text may refer to just one Agent. Check each member’s saved equipment above.'
                : '旧记录可能只描述一名代理人。各成员的配装见上方。'}
            </p>
          )}
          {recorded.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </details>
      )}
    </>
  )
}

export function BackupDetails({
  entry,
  index,
  close,
}: {
  entry: Entry
  index: Index
  close: () => void
}) {
  return (
    <article className="br-detail" key={entry.key}>
      <header>
        <button type="button" onClick={close}>
          {index.en ? 'Back to list' : '返回列表'}
        </button>
        <Portrait index={index} entry={entry} />
        <div>
          <h2>{entry.title}</h2>
          <small>{entry.meta}</small>
        </div>
      </header>
      <Details entry={entry} index={index} />
    </article>
  )
}
