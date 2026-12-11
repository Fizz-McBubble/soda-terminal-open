import { useAppLocale } from '../i18n/translate'
import { Link } from 'react-router-dom'
import { BackNavigation } from '../components/BackNavigation'
import '../components/AppEntryState.css'

export function SavedAgentPlanRouteError({
  status,
  agentId,
}: {
  status: 'missing' | 'references_changed'
  agentId: string
}) {
  const isEn = useAppLocale() === 'en'
  if (status === 'missing')
    return (
      <section className="panel">
        <h1>{isEn ? 'Saved build not found' : '找不到已保存方案'}</h1>
        <p>
          {isEn
            ? 'This build belongs to another Agent or is no longer in this account.'
            : '该方案不属于当前代理人，或已不在这个账户中。'}
        </p>
        <div className="app-recovery-actions">
          <BackNavigation
            className="button"
            label={isEn ? 'Back to Agent Builds' : '返回养成'}
            to="/development"
          />
        </div>
      </section>
    )
  return (
    <section className="panel">
      <h1>{isEn ? 'Some Drive Discs in this build are missing' : '方案中的部分驱动盘已找不到'}</h1>
      <p>
        {isEn
          ? 'Choose a new loadout and save it to replace this incomplete build.'
          : '这份方案已不完整，请重新搭配后保存。'}
      </p>
      <div className="app-recovery-actions">
        <BackNavigation
          className="button"
          label={isEn ? 'Back to Agent Builds' : '返回养成'}
          to="/development"
        />
        <Link className="button button--primary" to={`/development/${agentId}`}>
          {isEn ? 'Choose a new loadout' : '重新搭配'}
        </Link>
      </div>
    </section>
  )
}
