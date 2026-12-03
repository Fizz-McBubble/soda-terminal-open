import { VisualEntityImage } from '../../VisualEntityImage'
import { CatalogReferencePanel } from './CatalogReference'
import { getAgentName, getAgentSpecialtyLabel } from '../../../application/publicRosterNames'
import { Field, Identity, Save } from './EditorShared'
import { useDraft } from './state'
import {
  bangbooBaseSkillLevelForStars,
  bangbooReferenceLevel,
  bangbooReferenceStars,
} from '../../../gameDataPacks/bangbooPlanningBaseline'
import type { AssetGoldenProps, BangbooDraft, CatalogItem, DiscItem } from './types'

export function WEngineEditor({ props, item }: { props: AssetGoldenProps; item: CatalogItem }) {
  const users = props.roster.agents.filter(
    (agent) =>
      props.accountId !== 'no-account' && agent.owned && agent.wEngineDetails.id === item.stableId,
  )
  return (
    <>
      {Identity(
        item,
        `${item.rarity ?? ''}级 · ${getAgentSpecialtyLabel(item.specialty)}`,
        users.length ? '已使用' : '图鉴预览',
      )}
      <CatalogReferencePanel item={item} />
      {users.length > 0 && (
        <section className="editor-section" aria-label="使用代理人">
          <h3>使用代理人</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {users.map((agent) => {
              const name =
                props.catalog.agents.find((entry) => entry.stableId === agent.agentId)
                  ?.playerName ?? getAgentName(agent.agentId)
              return (
                <span key={agent.agentId} title={name} className="engine-user-avatar">
                  <VisualEntityImage
                    entityType="agent"
                    entityId={agent.agentId}
                    slotId="agent.square-avatar"
                    consumer="assets.editor"
                    name={name}
                  />
                </span>
              )
            })}
          </div>
        </section>
      )}
    </>
  )
}

export function BangbooEditor({ props, item }: { props: AssetGoldenProps; item: CatalogItem }) {
  const source = props.roster.bangboos.find((row) => row.bangbooId === item.stableId)
  const canEdit = Boolean(source && props.accountId !== 'no-account')
  const referenceStars = bangbooReferenceStars(item.rarity)
  const { draft, dirty, stale, baseRevision, setDraft, rebase } = useDraft<
    BangbooDraft | undefined
  >(
    source,
    JSON.stringify(source ?? null),
    JSON.stringify([props.accountId, 'bangboo', item.stableId]),
    { retainOnUnmount: false },
  )
  const displayStars = draft?.owned ? (draft.stars ?? referenceStars) : referenceStars
  return (
    <div className="bangboo-editor">
      <div className="bangboo-editor__content">
        <div className="asset-editor-heading">
          {Identity(item, `${item.rarity ?? ''}级邦布`, draft?.owned ? '已拥有' : '图鉴预览')}
        </div>
        {canEdit && draft ? (
          <section className="editor-section" aria-label="账户邦布资料">
            <label className="field">
              <span>邦布拥有状态</span>
              <select
                aria-label="邦布拥有状态"
                value={draft.owned ? 'owned' : 'unowned'}
                onChange={(event) => setDraft({ ...draft, owned: event.target.value === 'owned' })}
              >
                <option value="unowned">未拥有</option>
                <option value="owned">已拥有</option>
              </select>
            </label>
            {draft.owned ? (
              <>
                <Field
                  label="邦布账户等级"
                  min={1}
                  max={bangbooReferenceLevel}
                  value={draft.level ?? 1}
                  onChange={(level) => setDraft({ ...draft, level })}
                />
                <Field
                  label="邦布账户星级"
                  min={1}
                  max={5}
                  value={draft.stars ?? 1}
                  onChange={(stars) => setDraft({ ...draft, stars, starsManuallySet: true })}
                />
              </>
            ) : null}
            {stale ? <p role="alert">账户资料已更新，请重新打开这只邦布后继续。</p> : null}
            <Save
              disabled={!dirty || stale}
              label="保存邦布资料"
              onSave={async () => {
                const savedRevision = await props.onSave({
                  kind: 'bangboos',
                  stableId: item.stableId,
                  baseRevision,
                  draft,
                })
                if (typeof savedRevision === 'string') rebase(draft, savedRevision)
              }}
            />
          </section>
        ) : null}
        <p>
          成型参考 · Lv.{bangbooReferenceLevel} · {referenceStars}星 · 技能 Lv.
          {bangbooBaseSkillLevelForStars(referenceStars)}
        </p>
        <CatalogReferencePanel item={item} additionalAbilityLevel={displayStars} />
      </div>
    </div>
  )
}
export function DiscEditor({ item }: { props: AssetGoldenProps; item: DiscItem }) {
  return (
    <>
      <div className="asset-editor-heading">
        {Identity(
          item.set,
          `${item.rarity ? `${item.rarity}级` : '品质未确认'} · ${item.slot}号位 · +${item.level}`,
        )}
      </div>
      {item.rarity !== 'S' && <p>此盘记录已保留，不纳入配装和驱动盘分析。</p>}
      <CatalogReferencePanel item={item.set} />
      <section className="editor-section disc-editor-stats">
        <h3>词条</h3>
        <div className="main-stat">
          <span>
            主词条 · <strong>{item.mainStat}</strong>
          </span>
          {item.mainValue && <strong>{item.mainValue}</strong>}
        </div>
        <dl className="stats">
          {item.subStats.map((stat) => (
            <div key={stat.stat}>
              <dt>
                <strong>{stat.stat}</strong>
                <em>+{stat.upgrades}</em>
              </dt>
              <dd>{stat.value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="editor-section">
        {item.protections.includes('equipped') || item.protections.includes('planned') ? (
          <p className="inventory-protection-note">
            该盘已被{item.protections.includes('equipped') ? '当前装备' : ''}
            {item.protections.includes('equipped') && item.protections.includes('planned')
              ? '和'
              : ''}
            {item.protections.includes('planned') ? '已保存方案' : ''}引用，解除关系前不可删除。
          </p>
        ) : null}
      </section>
    </>
  )
}
