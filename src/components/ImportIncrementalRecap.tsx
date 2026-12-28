import { Award, Disc3, MinusCircle, Sparkles, TrendingUp, Users } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { Link, useInRouterContext } from 'react-router-dom'
import { getAgentName as getAgentNameZh } from '../application/publicRosterNames'
import type {
  ImportIncrementalRecap as ImportIncrementalRecapData,
  ImportUpgradedAgentRecap,
} from '../application/importIncrementalRecap'
import { resolveCurrentReleasedIdentity } from '../gameDataPacks/currentReleasedIdentityMap'
import { useI18n, type AppLocale } from '../i18n'
import { resolveAgentName } from '../i18n/entityDictionary'
import { getAgentSignatureHex } from './share/agentSignatureColors'
import './ImportIncrementalRecap.css'

function resolveLocalizedAgentDisplay(
  agentId: string,
  locale: AppLocale,
): {
  canonicalId: string
  name: string
  color: string
} {
  const canonicalId = resolveCurrentReleasedIdentity(agentId)
  const zh = getAgentNameZh(canonicalId)
  const fallback = zh === '未知代理人' ? (locale === 'en' ? 'Unknown Agent' : zh) : zh
  return {
    canonicalId,
    name: resolveAgentName(canonicalId, fallback, locale),
    color: getAgentSignatureHex(canonicalId) ?? '#5849a8',
  }
}

function formatUpgradeTags(item: ImportUpgradedAgentRecap, isEn: boolean): string[] {
  const tags: string[] = []
  if (item.nextLevel > item.previousLevel) {
    tags.push(
      isEn
        ? `Lv.${item.previousLevel} → ${item.nextLevel}`
        : `等级 ${item.previousLevel} → ${item.nextLevel}`,
    )
  }
  if (item.nextMindscape > item.previousMindscape) {
    tags.push(
      isEn
        ? `M${item.previousMindscape} → M${item.nextMindscape}`
        : `影画 ${item.previousMindscape} → ${item.nextMindscape}`,
    )
  }
  if (item.coreDelta > 0) tags.push(isEn ? `Core +${item.coreDelta}` : `核心技 +${item.coreDelta}`)
  if (item.skillDelta > 0)
    tags.push(isEn ? `Skills +${item.skillDelta}` : `技能 +${item.skillDelta}`)
  if (item.wEngineChanged) tags.push(isEn ? 'W-Engine Swapped' : '更换音擎')
  else if (item.wEngineRefinementUp) tags.push(isEn ? 'W-Engine Ref ↑' : '音擎精炼 ↑')
  else if (item.wEngineLevelUp) tags.push(isEn ? 'W-Engine Lv ↑' : '音擎等级 ↑')
  return tags
}

function RecapNavLink({
  to,
  className,
  children,
}: {
  to: string
  className?: string
  children: ReactNode
}) {
  const inRouter = useInRouterContext()
  const cls = className ?? 'import-recap__jump'
  if (inRouter) {
    return (
      <Link className={cls} to={to}>
        {children}
      </Link>
    )
  }
  return (
    <a className={cls} href={to}>
      {children}
    </a>
  )
}

function inventoryNote(changes: ImportIncrementalRecapData['lowerRankChanges'], isEn: boolean) {
  if (!changes.length) return null
  const summary = changes.map(({ rank, added, updated, removed }) => {
    const counts = [
      added && (isEn ? `${added} added` : `新增 ${added} 张`),
      updated && (isEn ? `${updated} updated` : `更新 ${updated} 张`),
      removed && (isEn ? `${removed} removed locally` : `本机移除 ${removed} 张`),
    ].filter(Boolean)
    return isEn ? `${rank}-Rank · ${counts.join(', ')}` : `${rank} 级${counts.join('、')}`
  })
  return isEn
    ? `${summary.join(' · ')}. Only S-Rank discs are used for builds and analysis.`
    : `${summary.join('，')}。配装与分析只使用 S 级盘。`
}

export function ImportIncrementalRecap({
  recap,
  liveSDiscs = false,
}: {
  recap: ImportIncrementalRecapData
  liveSDiscs?: boolean
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const totalChangedAgents = recap.newAgents.length + recap.upgradedAgents.length

  const inventory = inventoryNote(recap.lowerRankChanges, isEn)
  const hasSChanges =
    recap.newSDiscs || recap.upgradedSDiscs || recap.newMaxedSDiscs || recap.removedSDiscs

  // A fresh read can restore marking evidence even when no disc was added.
  const markLink =
    liveSDiscs && recap.totalSDiscs > 0 ? (
      <RecapNavLink to="/warehouse/discs">
        {isEn ? 'Review and mark Drive Discs' : '去驱动盘分析，查看建议并补标'}
      </RecapNavLink>
    ) : null

  if (!recap.hasMeaningfulChanges || (!hasSChanges && !totalChangedAgents)) {
    return (
      <section
        className="import-recap import-recap--steady"
        aria-label={isEn ? 'Import recap' : '本次导入增量复盘'}
      >
        <p className="import-recap__steady-note">
          {inventory ??
            (isEn
              ? 'No new S-Rank discs or Agent upgrades were detected. Saved plans are unchanged.'
              : '本次未检出新增 S 级驱动盘或代理人养成提升，已保存方案保持不变。')}
        </p>
        {markLink}
      </section>
    )
  }

  const maxVisibleAgents = 6
  const agentRows: Array<{
    key: string
    canonicalId: string
    name: string
    color: string
    badges: string[]
    isNew: boolean
  }> = [
    ...recap.newAgents.map((item) => {
      const info = resolveLocalizedAgentDisplay(item.agentId, locale)
      return {
        key: `new-${item.agentId}`,
        canonicalId: info.canonicalId,
        name: info.name,
        color: info.color,
        badges: [
          isEn ? 'New' : '新入库',
          isEn ? `Lv.${item.level}` : `等级 ${item.level}`,
          ...(item.mindscape > 0 ? [isEn ? `M${item.mindscape}` : `${item.mindscape}影`] : []),
        ],
        isNew: true,
      }
    }),
    ...recap.upgradedAgents.map((item) => {
      const info = resolveLocalizedAgentDisplay(item.agentId, locale)
      return {
        key: `up-${item.agentId}`,
        canonicalId: info.canonicalId,
        name: info.name,
        color: info.color,
        badges: formatUpgradeTags(item, isEn),
        isNew: false,
      }
    }),
  ]
  const visibleAgents = agentRows.slice(0, maxVisibleAgents)
  const hiddenAgentCount = Math.max(0, agentRows.length - visibleAgents.length)

  return (
    <details className="import-recap" open>
      <summary className="import-recap__summary">
        <span className="import-recap__title">
          <Sparkles size={15} aria-hidden="true" />
          <span>{isEn ? 'Import Incremental Recap' : '本次导入增量复盘'}</span>
        </span>
        <span className="import-recap__hint">
          {isEn
            ? 'Local before/after diff · saved plans untouched'
            : '本地前后快照对比 · 不改写既有方案'}
        </span>
      </summary>

      <div className="import-recap__body">
        <div className="import-recap__metrics">
          <div
            className="import-recap__metric"
            data-positive={recap.newSDiscs > 0 ? 'true' : undefined}
          >
            <span className="import-recap__metric-label">
              <Disc3 size={13} aria-hidden="true" />
              {isEn ? 'New S-Rank Discs' : '新增 S 级驱动盘'}
            </span>
            <strong
              className="import-recap__metric-value"
              data-positive={recap.newSDiscs > 0 ? 'true' : undefined}
            >
              +{recap.newSDiscs}
            </strong>
          </div>
          {(recap.removedSDiscs ?? 0) > 0 && (
            <div className="import-recap__metric">
              <span className="import-recap__metric-label">
                <MinusCircle size={13} aria-hidden="true" />
                {isEn ? 'S-Rank removed locally' : '本机移除 S 盘'}
              </span>
              <strong className="import-recap__metric-value">-{recap.removedSDiscs}</strong>
            </div>
          )}
          {recap.upgradedSDiscs > 0 && recap.newMaxedSDiscs === 0 ? (
            <div className="import-recap__metric" data-positive="true">
              <span className="import-recap__metric-label">
                <TrendingUp size={13} aria-hidden="true" />
                {isEn ? 'Upgraded S-Discs' : '强化升级 S 盘'}
              </span>
              <strong className="import-recap__metric-value" data-positive="true">
                +{recap.upgradedSDiscs}
              </strong>
            </div>
          ) : (
            <div
              className="import-recap__metric"
              data-positive={recap.newMaxedSDiscs > 0 ? 'true' : undefined}
            >
              <span className="import-recap__metric-label">
                <Award size={13} aria-hidden="true" />
                {isEn ? 'Newly +15 S-Discs' : '新晋 +15 满级 S 盘'}
              </span>
              <strong
                className="import-recap__metric-value"
                data-positive={recap.newMaxedSDiscs > 0 ? 'true' : undefined}
              >
                +{recap.newMaxedSDiscs}
              </strong>
            </div>
          )}
          <div
            className="import-recap__metric"
            data-positive={totalChangedAgents > 0 ? 'true' : undefined}
          >
            <span className="import-recap__metric-label">
              <Users size={13} aria-hidden="true" />
              {isEn ? 'Agents Added / Upgraded' : '代理人新增 / 提升'}
            </span>
            <strong
              className="import-recap__metric-value"
              data-positive={totalChangedAgents > 0 ? 'true' : undefined}
            >
              {isEn ? totalChangedAgents : `${totalChangedAgents} 位`}
            </strong>
          </div>
        </div>

        {inventory && <p className="import-recap__steady-note">{inventory}</p>}

        {visibleAgents.length > 0 && (
          <ul
            className="import-recap__agents"
            aria-label={isEn ? 'Updated Agents' : '变动代理人明细'}
          >
            {visibleAgents.map((agent) => (
              <li
                key={agent.key}
                className={`import-recap__agent-row${agent.isNew ? ' is-new' : ''}`}
                style={{ '--recap-agent-sig': agent.color } as CSSProperties}
              >
                <RecapNavLink
                  className="import-recap__agent-link"
                  to={`/development/${agent.canonicalId}`}
                >
                  <span className="import-recap__agent-dot" aria-hidden="true" />
                  <span className="import-recap__agent-name">{agent.name}</span>
                </RecapNavLink>
                <span className="import-recap__agent-tags">
                  {agent.badges.map((badge) => (
                    <span key={badge} className="import-recap__agent-tag">
                      {badge}
                    </span>
                  ))}
                </span>
              </li>
            ))}
            {hiddenAgentCount > 0 && (
              <li className="import-recap__agent-more">
                {isEn
                  ? `+${hiddenAgentCount} more agents updated`
                  : `另有 ${hiddenAgentCount} 位代理人变动`}
              </li>
            )}
          </ul>
        )}

        <div className="import-recap__jumps">
          {markLink ??
            (recap.newSDiscs > 0 || recap.newMaxedSDiscs > 0 ? (
              <RecapNavLink to="/warehouse/discs">
                <span>
                  {isEn ? 'Inspect new discs in Warehouse' : '去驱动盘仓库查看新盘与清仓候选'}
                </span>
              </RecapNavLink>
            ) : null)}
          <RecapNavLink to="/loadouts/team">
            <span>{isEn ? 'Check Team Loadouts for upgrades' : '去队伍配装核对新盘提升'}</span>
          </RecapNavLink>
        </div>
      </div>
    </details>
  )
}
