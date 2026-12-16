import comparison from '../../gameDataPacks/data/reviewed-roxy-m1-m2-fixed-rotation.3.4.json'
import { getReviewedCinemaGuidanceEn } from '../../gameDataPacks/active/reviewedCinemaGuidanceEn'
import { currentVersionProjection } from '../../gameDataPacks/currentVersionProjection'
import { formatLocaleNumber, useI18n } from '../../i18n'
import { getAgentName } from '../../i18n/localizedRosterNames'
import type { AgentSummary } from './types'

export function AgentCinemaReference({ agent }: { agent: AgentSummary }) {
  const { locale, t } = useI18n()
  const sep = locale === 'en' ? ', ' : '、'
  const cinema = agent.skillStatus === 'stale' ? null : agent.cinema
  const currentMindscape = agent.mindscape ?? 0
  const nextKeyCinema = cinema?.key.find(({ level }) => level > currentMindscape)
  const nextCinema = nextKeyCinema ?? cinema?.optional.find(({ level }) => level > currentMindscape)
  const showComparison =
    agent.agentId === comparison.agentId &&
    currentMindscape === comparison.fromMindscape &&
    currentVersionProjection.gameVersion === comparison.gameVersion &&
    currentVersionProjection.packageVersion === comparison.packageVersion &&
    currentVersionProjection.phase === comparison.phase
  const en = locale === 'en'
  const enReview = en ? getReviewedCinemaGuidanceEn(agent.agentId) : undefined
  const nextEffectText = nextCinema
    ? ((en ? enReview?.effects?.[nextCinema.level] : undefined) ?? nextCinema.effect)
    : undefined
  return (
    <section className="next-cinema" aria-label={t('dev.overview.cinemaHeading')}>
      <strong>{t('dev.overview.cinemaHeading')}</strong>
      {cinema ? (
        <>
          {cinema.key.length > 0 ? (
            <p>
              {t('dev.overview.keyMindscapes', {
                levels: cinema.key
                  .map(({ level }) => t('dev.overview.mindscapeTag', { level }))
                  .join(sep),
              })}
            </p>
          ) : null}
          {cinema.optional.length > 0 ? (
            <p>
              {en ? 'Optional upgrades' : '可选提升'} ·{' '}
              {cinema.optional
                .map(({ level }) => t('dev.overview.mindscapeTag', { level }))
                .join(sep)}
            </p>
          ) : null}
          {nextCinema ? (
            <>
              <p>
                {en
                  ? `Current M${currentMindscape} · ${nextKeyCinema ? 'Next key' : 'Next optional'} M${nextCinema.level}`
                  : `当前 ${currentMindscape}影 · ${nextKeyCinema ? '下一关键' : '下一可选'} ${nextCinema.level}影`}
              </p>
              {nextEffectText ? <small>{nextEffectText}</small> : null}
            </>
          ) : (
            <p>
              {en
                ? `Current M${currentMindscape} · ${currentMindscape === 6 ? 'All Mindscapes unlocked' : 'Listed Mindscapes unlocked'}`
                : `当前 ${currentMindscape}影 · ${currentMindscape === 6 ? '影画已全部解锁' : '已达到所列影画目标'}`}
            </p>
          )}
          {showComparison ? (
            <details>
              <summary>{en ? 'M1 → M2 fixed-rotation comparison' : 'M1 → M2 固定循环参考'}</summary>
              <p>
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
                  <p key={defense}>
                    {en ? `${defense} DEF · Team DPS` : `${defense} 防御 · 整队 DPS`}{' '}
                    {[...new Set(percentages)].join('–')} ({delta})
                  </p>
                )
              })}
              <p>
                {en ? 'First Stun' : '首次失衡'}{' '}
                {comparison.firstStun
                  .map((time) => formatLocaleNumber(time, { maximumFractionDigits: 2 }, locale))
                  .join(' → ')}
                {en ? 's' : ' 秒'}
              </p>
              <small>
                {en
                  ? "Same gear and actions. Don't Catch a Chill adds 5% Daze and raises the Stun multiplier by 30 percentage points. This rotation stays on Roxy while she spins."
                  : '同配装同操作。「小心风寒」失衡值提升 5%，命中后使失衡易伤倍率提高 30 个百分点。本轮自旋期间留场。'}
              </small>
            </details>
          ) : null}
          {cinema.investment.length > 0 ? (
            <details>
              <summary>
                {en ? 'Mindscape and signature W-Engine investment order' : '影画与专武投入顺序'}
              </summary>
              <small>
                {en
                  ? 'Each pair lists Mindscape and signature W-Engine refinement. 0 means the signature W-Engine is unowned.'
                  : '每组数字分别表示影画等级和专武精炼，0 表示未持有专武。'}
              </small>
              {cinema.investment.map((order) => {
                const conditionText =
                  (en && order.condition ? enReview?.conditions?.[order.condition] : undefined) ??
                  order.condition
                return (
                  <p key={`${order.sourceUrl}:${order.condition ?? ''}`}>
                    {conditionText ? (
                      <span>
                        {conditionText}
                        <br />
                      </span>
                    ) : null}
                    {order.steps.join(' → ')}{' '}
                    <a href={order.sourceUrl} target="_blank" rel="noreferrer">
                      {en ? 'Source' : '来源'}
                    </a>
                  </p>
                )
              })}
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
