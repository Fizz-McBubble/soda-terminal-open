import { VisualEntityImage } from '../../components/VisualEntityImage'
import type { DiscFact } from './types'
import type { VisualAssetConsumer } from '../../assets/visualAssetSlots'
import { computeDiscEffectiveFullness } from './targetProgressMeter'

/** The same six-slot fact card in the workbench and comparison. */
export function DevelopmentDiscCard({
  disc,
  changed,
  slotAction,
  showGrade = true,
  consumer = 'agent-development.workbench',
  conflictContext = 'development',
}: {
  disc: DiscFact
  changed?: boolean | null
  slotAction?: string
  showGrade?: boolean
  consumer?: VisualAssetConsumer
  conflictContext?: 'development' | 'equipment_or_plan' | 'comparison'
}) {
  const subs = [...disc.subs]
  while (subs.length < 4) subs.push({ name: '未录入', value: '—', hits: 0 })
  const users = disc.conflicts ?? []
  const usageLabel = (
    name: string,
    usage?: NonNullable<DiscFact['conflicts']>[number]['usage'],
  ) => {
    if (conflictContext === 'comparison') {
      if (usage === 'current_equipment') return `当前装备：${name}`
      if (usage === 'equipment_and_plan') return `当前装备：${name}（也用于其养成方案）`
    }
    return conflictContext === 'equipment_or_plan'
      ? `与${name}的${usage === 'current_equipment' ? '当前装备' : usage === 'saved_plan' ? '保存方案' : usage === 'equipment_and_plan' ? '当前装备及保存方案' : '装备或保存方案'}共用`
      : `已用于${name}的养成方案`
  }
  const visibleCount = conflictContext === 'comparison' ? 1 : 2
  const remainingUsers = users.slice(visibleCount)
  const remainingUsage =
    conflictContext === 'development'
      ? `还用于${remainingUsers.map(({ name }) => name).join('、')}的养成方案`
      : remainingUsers.map(({ name, usage }) => usageLabel(name, usage)).join('；')
  const mainLabel = disc.main.replace(/百分比$/, '').replace(/属性伤害$/, '伤害')
  const statusClass = changed === true ? 'is-changed' : changed === false ? 'is-retained' : ''
  return (
    <article
      className={`disc-card development-disc-card ${statusClass}`.trim()}
      data-slot={disc.slot}
      data-comparison={changed === true ? 'changed' : changed === false ? 'retained' : undefined}
      data-result-layer={disc.slot}
    >
      <header>
        <span className="development-disc-card__slot">{disc.slot}号位</span>
        <div className="development-disc-card__corner">
          <b
            className={`development-disc-card__badge ${
              changed === true ? 'is-changed-badge' : changed === false ? 'is-retained-badge' : ''
            }`.trim()}
          >
            {changed === undefined
              ? !showGrade || disc.grade === '未评定'
                ? (disc.score ?? '—')
                : [disc.grade, disc.score].filter((x) => x !== undefined).join(' · ')
              : changed === null
                ? '候选盘'
                : changed
                  ? '需替换'
                  : '沿用'}
          </b>
          {users.slice(0, visibleCount).map((user) => (
            <span
              className="development-disc-card__user"
              key={user.agentId}
              data-current-equipment={
                conflictContext === 'comparison' &&
                (user.usage === 'current_equipment' || user.usage === 'equipment_and_plan')
                  ? true
                  : undefined
              }
              tabIndex={0}
              role="img"
              aria-label={usageLabel(user.name, user.usage)}
            >
              <VisualEntityImage
                entityType="agent"
                entityId={user.agentId}
                name={user.name}
                slotId="agent.square-avatar"
                consumer={consumer}
              />
              <span className="development-disc-card__tooltip" aria-hidden="true">
                {usageLabel(user.name, user.usage)}
              </span>
            </span>
          ))}
          {remainingUsers.length ? (
            <span
              className="development-disc-card__user"
              tabIndex={0}
              role="img"
              aria-label={remainingUsage}
            >
              +{remainingUsers.length}
              <span className="development-disc-card__tooltip" aria-hidden="true">
                {remainingUsage}
              </span>
            </span>
          ) : null}
        </div>
      </header>
      <div className="development-disc-card__main">
        {disc.visual ? (
          <VisualEntityImage
            className="disc-visual"
            {...disc.visual}
            slotId="drive-disc-set.icon"
            consumer={consumer}
          />
        ) : disc.image ? (
          <img src={disc.image} alt={`${disc.set}图标`} />
        ) : null}
        <span className="development-disc-card__identity">
          <strong>{disc.set}</strong>
          <span
            className="development-disc-card__main-stat"
            title={`${disc.main} ${disc.mainValue} · +${disc.level}`}
          >
            <span>
              {mainLabel} <b>{disc.mainValue}</b>
            </span>{' '}
            <em>+{disc.level}</em>
          </span>
        </span>
      </div>
      <ul>
        {subs.map((sub, index) => (
          <li
            className={
              sub.effective ? 'is-effective' : sub.name === '未录入' ? 'is-empty' : 'is-non-target'
            }
            key={index}
          >
            <span>
              {sub.name}
              {sub.hits > 0 ? (
                <>
                  {' '}
                  <em title={`已强化 ${sub.hits} 次`}>+{sub.hits}</em>
                </>
              ) : null}
            </span>{' '}
            <b>{sub.value}</b>
          </li>
        ))}
      </ul>
      {/\d/.test(disc.effective) || slotAction ? (
        <footer>
          {/\d/.test(disc.effective)
            ? (() => {
                const fullness = computeDiscEffectiveFullness(disc.effective)
                return (
                  <span
                    className="development-disc-card__effective"
                    title="有效词条数（含初始词条与强化命中，与社区有效词条口径一致）"
                  >
                    <span>有效副属性 {disc.effective}</span>
                    {fullness ? (
                      <span
                        className="development-disc-card__fullness"
                        data-fullness-tier={fullness.tier}
                        aria-hidden="true"
                      >
                        <i style={{ width: `${fullness.fillPercent}%` }} />
                      </span>
                    ) : null}
                  </span>
                )
              })()
            : null}
          {slotAction ? (
            <strong className="development-disc-card__slot-action">{slotAction}</strong>
          ) : null}
        </footer>
      ) : null}
    </article>
  )
}
