import { VisualEntityImage } from '../../components/VisualEntityImage'
import {
  resolveAgentName,
  resolveDisplayStatLabel,
  resolveDriveDiscSetName,
  useI18n,
} from '../../i18n'
import type { DiscFact, DiscStatMatch } from './types'
import type { VisualAssetConsumer } from '../../assets/visualAssetSlots'
import { computeDiscEffectiveFullness } from './targetProgressMeter'

/** The same six-slot fact card in the workbench and comparison. */
export function DevelopmentDiscCard({
  disc,
  changed,
  statMatch,
  slotAction,
  showGrade = true,
  consumer = 'agent-development.workbench',
  conflictContext = 'development',
}: {
  disc: DiscFact
  changed?: boolean | null
  statMatch?: DiscStatMatch
  slotAction?: string
  showGrade?: boolean
  consumer?: VisualAssetConsumer
  conflictContext?: 'development' | 'equipment_or_plan' | 'comparison'
}) {
  const { locale, t } = useI18n()
  const emptySubName = t('discCard.emptySub')
  const subs = [...disc.subs]
  while (subs.length < 4) subs.push({ name: '未录入', value: '—', hits: 0 })
  const users = disc.conflicts ?? []
  const displayUserName = (user: NonNullable<DiscFact['conflicts']>[number]) =>
    resolveAgentName(user.agentId, user.name, locale)
  const wearer =
    conflictContext === 'development'
      ? undefined
      : users.find(({ usage }) => usage === 'current_equipment' || usage === 'equipment_and_plan')
  const usageLabel = (
    name: string,
    usage?: NonNullable<DiscFact['conflicts']>[number]['usage'],
  ) => {
    if (conflictContext === 'comparison') {
      if (usage === 'current_equipment')
        return locale === 'en' ? `Equipped by ${name}` : `当前装备：${name}`
      if (usage === 'equipment_and_plan')
        return locale === 'en'
          ? `Equipped by ${name} and used in their build plan`
          : `当前装备：${name}（也用于其养成方案）`
    }
    if (conflictContext !== 'equipment_or_plan') return t('discCard.conflictDev', { name })
    const usageText =
      usage === 'current_equipment'
        ? t('discCard.usage.currentEquipment')
        : usage === 'saved_plan'
          ? t('discCard.usage.savedPlan')
          : usage === 'equipment_and_plan'
            ? t('discCard.usage.equipmentAndPlan')
            : t('discCard.usage.default')
    return t('discCard.conflictShared', { name, usage: usageText })
  }
  const visibleCount = conflictContext === 'comparison' ? 1 : 2
  const remainingUsers = users.slice(visibleCount)
  const remainingUsage =
    conflictContext === 'development'
      ? t('discCard.conflictMoreDev', {
          names: remainingUsers.map(displayUserName).join(locale === 'en' ? ', ' : '、'),
        })
      : remainingUsers
          .map((user) => usageLabel(displayUserName(user), user.usage))
          .join(locale === 'en' ? '; ' : '；')
  const setName =
    locale === 'en' && disc.visual?.entityId
      ? resolveDriveDiscSetName(disc.visual.entityId, disc.set, locale)
      : disc.set
  const mainStatFull = locale === 'en' ? resolveDisplayStatLabel(disc.main, { locale }) : disc.main
  const mainLabel =
    locale === 'en' ? mainStatFull : disc.main.replace(/百分比$/, '').replace(/属性伤害$/, '伤害')
  const rollCount =
    locale === 'en' ? /^(\d+)\s*(?:次命中|rolls?)$/u.exec(disc.effective)?.[1] : undefined
  const statusClass = changed === true ? 'is-changed' : changed === false ? 'is-retained' : ''
  return (
    <article
      className={`disc-card development-disc-card ${statusClass}`.trim()}
      data-slot={disc.slot}
      data-comparison={changed === true ? 'changed' : changed === false ? 'retained' : undefined}
      data-result-layer={disc.slot}
    >
      <header>
        <div className="development-disc-card__slot-label">
          <span className="development-disc-card__slot">
            {t('discCard.slot', { slot: disc.slot })}
          </span>
          {wearer ? (
            <small
              className="development-disc-card__wearer"
              title={usageLabel(displayUserName(wearer), wearer.usage)}
            >
              {t('discCard.wearer', { name: displayUserName(wearer) })}
            </small>
          ) : null}
        </div>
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
                ? t('discCard.candidate')
                : changed
                  ? t('discCard.replace')
                  : t('discCard.keep')}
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
              onClick={(event) => event.currentTarget.focus()}
              role="img"
              aria-label={usageLabel(displayUserName(user), user.usage)}
            >
              <VisualEntityImage
                entityType="agent"
                entityId={user.agentId}
                name={displayUserName(user)}
                slotId="agent.square-avatar"
                consumer={consumer}
              />
              <span className="development-disc-card__tooltip" aria-hidden="true">
                {usageLabel(displayUserName(user), user.usage)}
              </span>
            </span>
          ))}
          {remainingUsers.length ? (
            <span
              className="development-disc-card__user"
              tabIndex={0}
              onClick={(event) => event.currentTarget.focus()}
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
            name={setName}
            slotId="drive-disc-set.icon"
            consumer={consumer}
          />
        ) : disc.image ? (
          <img src={disc.image} alt={t('discCard.setIconAlt', { set: setName })} />
        ) : null}
        <span className="development-disc-card__identity">
          <strong>{setName}</strong>
          <span
            className="development-disc-card__main-stat"
            data-linked={statMatch?.main || undefined}
            title={`${mainStatFull} ${disc.mainValue} · +${disc.level}`}
          >
            <span>
              {mainLabel} <b>{disc.mainValue}</b>
            </span>{' '}
            <em>+{disc.level}</em>
          </span>
        </span>
      </div>
      <ul>
        {subs.map((sub, index) => {
          const isEmpty = sub.name === '未录入'
          const subLabel = isEmpty
            ? emptySubName
            : locale === 'en'
              ? resolveDisplayStatLabel(sub.name, { locale })
              : sub.name
          return (
            <li
              className={sub.effective ? 'is-effective' : isEmpty ? 'is-empty' : 'is-non-target'}
              key={index}
              data-linked={(!isEmpty && statMatch?.subs[index]) || undefined}
            >
              <span>
                {subLabel}
                {sub.hits > 0 ? (
                  <em
                    data-hit-tier={sub.hits >= 4 ? 'mythic' : sub.hits === 3 ? 'high' : 'mid'}
                    title={t('discCard.hitsTitle', { hits: sub.hits })}
                  >
                    +{sub.hits}
                  </em>
                ) : null}
              </span>
              <b>{sub.value}</b>
            </li>
          )
        })}
      </ul>
      {/\d/.test(disc.effective) || slotAction ? (
        <footer>
          {/\d/.test(disc.effective)
            ? (() => {
                const fullness = computeDiscEffectiveFullness(disc.effective)
                return (
                  <span
                    className="development-disc-card__effective"
                    title={t('discCard.effectiveSubsTitle')}
                  >
                    <span>
                      {locale === 'en'
                        ? rollCount
                          ? rollCount + ' effective rolls'
                          : 'Effective substats ' + disc.effective
                        : '有效副属性 ' + disc.effective}
                    </span>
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
