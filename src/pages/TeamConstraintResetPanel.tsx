import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'
import { useState } from 'react'
import { useI18n } from '../i18n'
import { playerErrorMessage } from '../application/playerErrorMessage'
import {
  getTeamPortfolioPreference,
  restoreDefaultTeamRecommendation,
} from '../accounts/teamPortfolioPreference'

export function TeamConstraintResetPanel({
  accountId,
  activeCount,
  teamCount,
  blocked = false,
}: {
  accountId: string | null | undefined
  activeCount: number
  teamCount: number
  blocked?: boolean
}) {
  const copy = useSecondarySurfaceCopy()
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const [message, setMessage] = useState('')
  const restore = async () => {
    if (!accountId) return
    try {
      const preference = await getTeamPortfolioPreference(accountId)
      await restoreDefaultTeamRecommendation(accountId, preference)
      setMessage(
        isEn
          ? 'Default recommendations restored. Reanalyze teams to apply.'
          : '已恢复默认推荐，请重新分析当前队伍。',
      )
    } catch (error) {
      setMessage(
        playerErrorMessage(
          error,
          isEn ? 'Failed to restore default recommendations.' : '恢复默认推荐失败。',
        ),
      )
    }
  }
  return (
    <section
      className={`f5v-box-analysis-stale${blocked ? ' f5v-box-constraint-blocked' : ''}`}
      role="status"
    >
      <div>
        <h2>{blocked ? copy('当前固定条件无法同时满足') : copy('当前存在固定条件')}</h2>
        {blocked ? (
          <p>{copy('当前固定条件无法同时满足，暂时没有可直接执行的完整队伍。')}</p>
        ) : (
          <p>
            {activeCount}{' '}
            {[' ', copy('项固定成员、邦布、队伍或方案条件，队伍数量为'), ' '].join('')}
            {teamCount}
            {isEn ? '.' : '。'}
          </p>
        )}
        {message ? <p role="status">{copy(message)}</p> : null}
      </div>
      <button className="button button--secondary" type="button" onClick={restore}>
        {copy('恢复默认推荐')}
      </button>
    </section>
  )
}
