import { getAssetAttributeLabel } from '../../../application/publicAssetIdentityLabels'
import {
  getAgentEncyclopedia,
  getAgentCatalogBaseStats,
} from '../../../gameDataPacks/currentEncyclopedia'
import {
  resolveDisplayStatLabel,
  resolveFactionLabel,
  resolveSpecialAttributeLabel,
  useI18n,
} from '../../../i18n'
import { CatalogStats } from './CatalogReferenceShared'
import { AgentSkillReference } from './AgentSkillReference'
import type { AgentReferenceProgress } from './types'
import './AgentReference.css'

export function AgentReferencePanel({
  stableId,
  attribute,
  view = 'full',
  progress,
}: {
  stableId: string
  attribute?: string | null
  view?: 'full' | 'skills'
  progress?: AgentReferenceProgress
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const entry = getAgentEncyclopedia(stableId)
  const baseStats = getAgentCatalogBaseStats(stableId).map((stat) => ({
    ...stat,
    label: isEn ? resolveDisplayStatLabel(stat.label, { locale }) : stat.label,
  }))
  const base = (
    <div className="agent-reference__base">
      <CatalogStats
        title={isEn ? 'Base Stats · Lv.60' : '基础属性 · 60级'}
        label={isEn ? 'Agent base stats' : '代理人基础属性'}
        stats={baseStats}
        note={
          isEn
            ? 'Excludes W-Engine, Drive Discs, and Core Enhancement'
            : '未装备音擎、驱动盘，未计核心强化'
        }
      />
    </div>
  )
  if (!entry)
    return (
      <div className="agent-reference catalog-detail-reader">
        {baseStats.length > 0 && base}
        <p className="catalog-detail-reader__note">
          {isEn
            ? 'See the in-game Agent screen for skill and Mindscape details.'
            : '技能与影画详情可在游戏内的代理人页面查看。'}
        </p>
      </div>
    )
  const attributeLabel = getAssetAttributeLabel(attribute ?? entry.attribute)
  const specialLabel =
    isEn && entry.specialAttribute
      ? resolveSpecialAttributeLabel(entry.specialAttribute, locale)
      : entry.specialAttribute
  const attributeText = [attributeLabel, specialLabel]
    .filter((value, index, values) => value && values.indexOf(value) === index)
    .join(' · ')
  const factionText =
    isEn && entry.faction ? resolveFactionLabel(entry.faction, locale) : entry.faction
  return (
    <div className="agent-reference catalog-detail-reader">
      <AgentSkillReference
        stableId={stableId}
        progress={progress}
        overview={
          view === 'full'
            ? () => (
                <>
                  <section
                    className="editor-section"
                    aria-label={isEn ? 'Agent Identity' : '代理人身份'}
                  >
                    <dl className="agent-reference__identity">
                      {attributeText && (
                        <div>
                          <dt>{isEn ? 'Attribute' : '属性'}</dt>
                          <dd>{attributeText}</dd>
                        </div>
                      )}
                      {entry.fullName && (
                        <div>
                          <dt>{isEn ? 'Full Name' : '全名'}</dt>
                          <dd>{entry.fullName}</dd>
                        </div>
                      )}
                      {factionText && (
                        <div>
                          <dt>{isEn ? 'Faction' : '阵营'}</dt>
                          <dd>{factionText}</dd>
                        </div>
                      )}
                    </dl>
                  </section>
                  {base}
                </>
              )
            : undefined
        }
      />
    </div>
  )
}
