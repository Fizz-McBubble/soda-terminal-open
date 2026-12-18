import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { useI18n } from '../i18n'

export function LegacyOptimizerRouteRedirect() {
  const location = useLocation()
  const [legacyParams] = useSearchParams()
  const agentId = legacyParams.get('agent')
  return (
    <Navigate
      replace
      to={
        agentId
          ? `/loadouts/agent/${encodeURIComponent(agentId)}`
          : location.pathname === '/optimizer'
            ? '/loadouts/team'
            : `${location.pathname.replace(/^\/optimizer/, '/loadouts')}${location.search}`
      }
    />
  )
}

export function NoOwned() {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  return (
    <section className="panel result-empty">
      <h1>{isEn ? 'No owned Agents recorded yet' : '还没有已拥有角色'}</h1>
      <p>
        {isEn
          ? 'Mark the Agents you own under My Assets → Agents before generating team recommendations.'
          : '先在「我的资产 → 代理人」标记已拥有角色，再生成队伍推荐。'}
      </p>
      <Link className="button button--primary primary-action" to="/assets/agents">
        {isEn ? 'Go to Agent Assets' : '前往代理人资产'}
      </Link>
    </section>
  )
}

export function LegacyResultRedirect() {
  const location = useLocation()
  const [params] = useSearchParams()
  const team = location.pathname.includes('/team/')
  const id = params.get(team ? 'team' : 'agent')
  return (
    <Navigate
      replace
      to={
        id
          ? `/loadouts/${team ? 'team' : 'agent'}/${encodeURIComponent(id)}`
          : `/loadouts/${team ? 'team' : 'agent'}`
      }
    />
  )
}
