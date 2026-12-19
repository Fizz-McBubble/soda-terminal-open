import { PairedCinemaComparison } from './PairedCinemaComparison'
import { selectReviewedMarginalGains } from './reviewedMindscapeMarginalGains'
import { getReviewedCinemaGuidanceEn } from '../../gameDataPacks/active/reviewedCinemaGuidanceEn'
import { publicVersionIdentity } from '../../application/publicVersionIdentity'
import { formatLocaleNumber, useI18n } from '../../i18n'
import { getAgentName } from '../../i18n/localizedRosterNames'
import type { AgentSummary } from './types'

const mindscapeLevels = [1, 2, 3, 4, 5, 6] as const

export function AgentCinemaReference({
  agent,
}: {
  agent: Pick<AgentSummary, 'agentId' | 'mindscape' | 'skillStatus' | 'cinema'>
}) {
  const { locale, t } = useI18n()
  const sep = locale === 'en' ? ', ' : '、'
  const cinema = agent.skillStatus === 'stale' ? null : agent.cinema
  const currentMindscape = agent.mindscape ?? 0
  const keyLevels = new Set(cinema?.key.map(({ level }) => level) ?? [])
  const optionalLevels = new Set(cinema?.optional.map(({ level }) => level) ?? [])
  const nextKeyCinema = cinema?.key.find(({ level }) => level > currentMindscape)
  const nextCinema = nextKeyCinema ?? cinema?.optional.find(({ level }) => level > currentMindscape)
  const marginalGains = selectReviewedMarginalGains({
    agentId: agent.agentId,
    currentMindscape,
    gameVersion: publicVersionIdentity.gameVersion,
    packageVersion: publicVersionIdentity.packageVersion,
    phase: publicVersionIdentity.phase,
  })
  const en = locale === 'en'
  const enReview = en ? getReviewedCinemaGuidanceEn(agent.agentId) : undefined
  const nextEffectText = nextCinema
    ? en
      ? (enReview?.effects?.[nextCinema.level] ??
        (nextCinema.effect && !/\p{Script=Han}/u.test(nextCinema.effect)
          ? nextCinema.effect
          : undefined))
      : nextCinema.effect
    : undefined
  return (
    <section className="next-cinema" aria-label={t('dev.overview.cinemaHeading')}>
      <div className="next-cinema__header">
        <strong>{t('dev.overview.cinemaHeading')}</strong>
        {cinema ? (
          <span className="next-cinema__current-badge">
            {en ? `M${currentMindscape}` : `${currentMindscape}影`}
          </span>
        ) : null}
      </div>
      {cinema ? (
        <>
          <ol
            className="next-cinema__track"
            aria-label={en ? 'Mindscape progression track' : '影画进度节点'}
          >
            {mindscapeLevels.map((level) => {
              const owned = level <= currentMindscape
              const tier = keyLevels.has(level)
                ? 'key'
                : optionalLevels.has(level)
                  ? 'optional'
                  : 'base'
              const isNext = nextCinema?.level === level
              return (
                <li
                  key={level}
                  className="next-cinema__node"
                  data-owned={owned ? 'true' : undefined}
                  data-tier={tier}
                  data-next={isNext ? 'true' : undefined}
                  title={
                    en
                      ? `M${level}${tier === 'key' ? ' · Key' : tier === 'optional' ? ' · Optional' : ''}${owned ? ' (Unlocked)' : isNext ? ' (Next)' : ''}`
                      : `${level}影${tier === 'key' ? ' · 关键' : tier === 'optional' ? ' · 可选' : ''}${owned ? '（已解锁）' : isNext ? '（下一目标）' : ''}`
                  }
                >
                  <span>{en ? `M${level}` : `${level}`}</span>
                  {tier !== 'base' ? <i aria-hidden="true" /> : null}
                </li>
              )
            })}
          </ol>
          {cinema.key.length > 0 || cinema.optional.length > 0 ? (
            <div className="next-cinema__meta">
              {cinema.key.length > 0 ? (
                <p className="next-cinema__tag next-cinema__tag--key">
                  {t('dev.overview.keyMindscapes', {
                    levels: cinema.key
                      .map(({ level }) => t('dev.overview.mindscapeTag', { level }))
                      .join(sep),
                  })}
                </p>
              ) : null}
              {cinema.optional.length > 0 ? (
                <p className="next-cinema__tag next-cinema__tag--optional">
                  {en ? 'Optional upgrades' : '可选提升'} ·{' '}
                  {cinema.optional
                    .map(({ level }) => t('dev.overview.mindscapeTag', { level }))
                    .join(sep)}
                </p>
              ) : null}
            </div>
          ) : null}
          <div className="next-cinema__next-card" data-complete={!nextCinema ? 'true' : undefined}>
            {nextCinema ? (
              <>
                <p className="next-cinema__next-heading">
                  {en
                    ? `Current M${currentMindscape} · ${nextKeyCinema ? 'Next key' : 'Next optional'} M${nextCinema.level}`
                    : `当前 ${currentMindscape}影 · ${nextKeyCinema ? '下一关键' : '下一可选'} ${nextCinema.level}影`}
                </p>
                {nextEffectText ? (
                  <small className="next-cinema__effect">{nextEffectText}</small>
                ) : null}
              </>
            ) : (
              <p className="next-cinema__next-heading">
                {en
                  ? `Current M${currentMindscape} · ${currentMindscape === 6 ? 'All Mindscapes unlocked' : 'Listed Mindscapes unlocked'}`
                  : `当前 ${currentMindscape}影 · ${currentMindscape === 6 ? '影画已全部解锁' : '已达到所列影画目标'}`}
              </p>
            )}
          </div>
          {agent.mindscape != null && (
            <PairedCinemaComparison agentId={agent.agentId} level={currentMindscape} />
          )}
          {marginalGains.map((comparison) => (
            <details key={comparison.id} className="next-cinema__panel">
              <summary>{en ? comparison.summaryEn : comparison.summaryZh}</summary>
              <div className="next-cinema__panel-body">
                <p className="next-cinema__context">
                  {comparison.agents.map(getAgentName).join(sep)} ·{' '}
                  {en
                    ? `${comparison.durationSeconds}s of action time · ${comparison.resistance * 100}% RES`
                    : `${comparison.durationSeconds} 行动秒 · ${comparison.resistance * 100}% 抗性`}
                </p>
                {comparison.scenes.map(({ defense, teamDpsDelta, teamDpsIncreaseRatio }) => {
                  const percentages = teamDpsIncreaseRatio.map((ratio) =>
                    formatLocaleNumber(
                      ratio,
                      { style: 'percent', maximumFractionDigits: 2, signDisplay: 'exceptZero' },
                      locale,
                    ),
                  )
                  const delta = formatLocaleNumber(
                    teamDpsDelta,
                    { maximumFractionDigits: 2, signDisplay: 'exceptZero' },
                    locale,
                  )
                  return (
                    <p key={defense} className="next-cinema__metric">
                      {en ? `${defense} DEF · Team DPS` : `${defense} 防御 · 整队 DPS`}{' '}
                      {[...new Set(percentages)].join('–')} ({delta})
                    </p>
                  )
                })}
                {comparison.firstStun ? (
                  <p className="next-cinema__metric">
                    {en ? 'First Stun' : '首次失衡'}{' '}
                    {comparison.firstStun
                      .map(
                        (time, index) =>
                          'M' +
                          (index === 0 ? comparison.fromMindscape : comparison.toMindscape) +
                          ' ' +
                          formatLocaleNumber(time, { maximumFractionDigits: 2 }, locale) +
                          (en ? 's' : ' 秒'),
                      )
                      .join(' · ')}
                  </p>
                ) : null}
                <small>{en ? comparison.noteEn : comparison.noteZh}</small>
              </div>
            </details>
          ))}
          {cinema.investment.length > 0 ? (
            <details className="next-cinema__panel next-cinema__investment">
              <summary>
                {en ? 'Mindscape and signature W-Engine investment order' : '影画与专武投入顺序'}
              </summary>
              <div className="next-cinema__panel-body">
                <small className="next-cinema__caption">
                  {en
                    ? 'Mindscape + signature rank. A second number of 0 means no signature.'
                    : '影画 + 专武精炼，后一个 0 表示无专武。'}
                </small>
                <div className="next-cinema__investment-list">
                  {cinema.investment.map((order) => {
                    const conditionText =
                      (en && order.condition
                        ? enReview?.conditions?.[order.condition]
                        : undefined) ?? order.condition
                    return (
                      <div
                        key={`${order.sourceUrl}:${order.condition ?? ''}`}
                        className="next-cinema__investment-row"
                      >
                        {conditionText ? (
                          <span className="next-cinema__investment-condition">{conditionText}</span>
                        ) : null}
                        <div className="next-cinema__investment-line">
                          <ol
                            className="next-cinema__steps"
                            aria-label={en ? 'Upgrade milestones' : '投入节点'}
                          >
                            {order.steps.map((step) => (
                              <li key={step}>{step}</li>
                            ))}
                          </ol>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </details>
          ) : null}
        </>
      ) : (
        <p>
          {agent.skillStatus === 'pending'
            ? t('dev.overview.cinemaPending')
            : agent.skillStatus === 'stale'
              ? t('dev.overview.cinemaStale')
              : t('dev.overview.cinemaNone')}
        </p>
      )}
    </section>
  )
}
