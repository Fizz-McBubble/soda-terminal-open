import { ArrowUpRight, Disc3, Sparkles, Users } from 'lucide-react'
import { Link, useInRouterContext } from 'react-router-dom'
import type {
  ImportIncrementalRecap as ImportIncrementalRecapData,
  ImportUpgradedAgentRecap,
} from '../application/importIncrementalRecap'
import { useI18n } from '../i18n'
import { resolveAgentName } from '../i18n/entityDictionary'
import './ImportIncrementalRecap.css'

function formatUpgradeTags(item: ImportUpgradedAgentRecap, isEn: boolean): string[] {
  const tags: string[] = []
  if (item.nextLevel > item.previousLevel) tags.push(`Lv.${item.previousLevel}→${item.nextLevel}`)
  if (item.nextMindscape > item.previousMindscape) {
    tags.push(
      isEn
        ? `M${item.previousMindscape}→M${item.nextMindscape}`
        : `${item.previousMindscape}→${item.nextMindscape}影`,
    )
  }
  if (item.coreDelta > 0) tags.push(isEn ? `Core +${item.coreDelta}` : `核心 +${item.coreDelta}`)
  if (item.skillDelta > 0) tags.push(isEn ? `Skills +${item.skillDelta}` : `技能 +${item.skillDelta}`)
  if (item.wEngineChanged) tags.push(isEn ? 'W-Engine changed' : '更换音擎')
  else if (item.wEngineRefinementUp) tags.push(isEn ? 'W-Engine Ref ↑' : '音擎精炼 ↑')
  else if (item.wEngineLevelUp) tags.push(isEn ? 'W-Engine Lv ↑' : '音擎等级 ↑')
  return tags
}

function RecapNavLink({ to, children }: { to: string; children: React.ReactNode }) {
  const inRouter = useInRouterContext()
  if (inRouter) {
    return (
      <Link className="import-recap__jump" to={to}>
        {children}
        <ArrowUpRight size={13} aria-hidden="true" />
      </Link>
    )
  }
  return (
    <a className="import-recap__jump" href={to}>
      {children}
      <ArrowUpRight size={13} aria-hidden="true" />
    </a>
  )
}

export function ImportIncrementalRecap({ recap }: { recap: ImportIncrementalRecapData }) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const totalChangedAgents = recap.newAgents.length + recap.upgradedAgents.length

  if (!recap.hasMeaningfulChanges) {
    return (
      <section className="import-recap import-recap--steady" aria-label={isEn ? 'Import recap' : '本次导入增量复盘'}>
        <p className="import-recap__steady-note">
          {isEn
            ? 'No new S-Rank Drive Discs or Agent upgrades were detected in this import. Your existing inventory and saved plans remain unchanged.'
            : '本次未检出新增 S 级驱动盘或代理人养成提升，既有盘库与已保存方案保持不变。'}
        </p>
      </section>
    )
  }

  const maxVisibleAgents = 5
  const agentChips: Array<{ key: string; name: string; badges: string[]; isNew: boolean }> = [
    ...recap.newAgents.map((item) => ({
      key: `new-${item.agentId}`,
      name: resolveAgentName(item.agentId, item.agentId, locale),
      badges: [
        isEn ? 'New' : '新入库',
        `Lv.${item.level}`,
        ...(item.mindscape > 0 ? [isEn ? `M${item.mindscape}` : `${item.mindscape}影`] : []),
      ],
      isNew: true,
    })),
    ...recap.upgradedAgents.map((item) => ({
      key: `up-${item.agentId}`,
      name: resolveAgentName(item.agentId, item.agentId, locale),
      badges: formatUpgradeTags(item, isEn),
      isNew: false,
    })),
  ]
  const visibleAgents = agentChips.slice(0, maxVisibleAgents)
  const hiddenAgentCount = Math.max(0, agentChips.length - visibleAgents.length)

  return (
    <details className="import-recap" open>
      <summary className="import-recap__summary">
        <span className="import-recap__title">
          <Sparkles size={15} aria-hidden="true" />
          <span>{isEn ? 'Import Incremental Recap' : '本次导入增量复盘'}</span>
        </span>
        <span className="import-recap__hint">
          {isEn ? 'Local before/after diff · zero changes to saved plans' : '本地前后快照对比 · 不改写既有方案'}
        </span>
      </summary>

      <div className="import-recap__body">
        <div className="import-recap__metrics">
          <div className="import-recap__metric">
            <span className="import-recap__metric-label">
              <Disc3 size={13} aria-hidden="true" />
              {isEn ? 'New S-Rank Discs' : '新增 S 级驱动盘'}
            </span>
            <strong className="import-recap__metric-value" data-positive={recap.newSDiscs > 0 ? 'true' : undefined}>
              +{recap.newSDiscs}
            </strong>
          </div>
          <div className="import-recap__metric">
            <span className="import-recap__metric-label">
              {isEn ? 'Newly +15 S-Discs' : '新晋 +15 满级 S 盘'}
            </span>
            <strong className="import-recap__metric-value" data-positive={recap.newMaxedSDiscs > 0 ? 'true' : undefined}>
              +{recap.newMaxedSDiscs}
            </strong>
          </div>
          <div className="import-recap__metric">
            <span className="import-recap__metric-label">
              <Users size={13} aria-hidden="true" />
              {isEn ? 'Agents Added / Upgraded' : '代理人新增 / 提升'}
            </span>
            <strong className="import-recap__metric-value" data-positive={totalChangedAgents > 0 ? 'true' : undefined}>
              {totalChangedAgents}
            </strong>
          </div>
        </div>

        {visibleAgents.length > 0 && (
          <ul className="import-recap__agents" aria-label={isEn ? 'Updated Agents' : '变动代理人明细'}>
            {visibleAgents.map((agent) => (
              <li
                key={agent.key}
                className={`import-recap__agent-pill${agent.isNew ? ' is-new' : ''}`}
              >
                <span className="import-recap__agent-name">{agent.name}</span>
                <span className="import-recap__agent-tags">{agent.badges.join(' · ')}</span>
              </li>
            ))}
            {hiddenAgentCount > 0 && (
              <li className="import-recap__agent-more">
                {isEn ? `+${hiddenAgentCount} more` : `另有 +${hiddenAgentCount} 位`}
              </li>
            )}
          </ul>
        )}

        <div className="import-recap__jumps">
          {recap.newSDiscs > 0 || recap.newMaxedSDiscs > 0 ? (
            <RecapNavLink to="/warehouse/discs">
              {isEn ? 'Inspect new discs in Warehouse' : '去驱动盘仓库查看新盘与清仓候选'}
            </RecapNavLink>
          ) : null}
          <RecapNavLink to="/loadouts/team">
            {isEn ? 'Check Team Loadouts for upgrades' : '去队伍配装核对新盘提升'}
          </RecapNavLink>
        </div>
      </div>
    </details>
  )
}
