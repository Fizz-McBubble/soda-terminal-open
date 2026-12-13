import { useI18n } from '../../../i18n'
import { useSecondarySurfaceCopy } from '../../../pages/secondarySurfaceCopy'
import { currentDriveDiscRecommendationCatalog } from '../../../gameDataPacks/currentDriveDiscRecommendationCatalog'
import { EffectDescription } from '../../EffectDescription'
import { discFourPieceText } from '../../../pages/publicDiscFacts'
import { WEngineReferencePanel } from './WEngineReference'
import { AgentReferencePanel } from './AgentReference'
import { BangbooReferencePanel } from './BangbooReference'
import type { CatalogReferenceProps } from './types'

export function CatalogReferencePanel({
  item,
  additionalAbilityLevel = 1,
  agentView,
  agentProgress,
}: CatalogReferenceProps) {
  const { locale, t } = useI18n()
  const copy = useSecondarySurfaceCopy()
  if (item.entityType === 'agent')
    return (
      <AgentReferencePanel
        key={item.stableId}
        stableId={item.stableId}
        attribute={item.attribute}
        view={agentView}
        progress={agentProgress}
      />
    )
  if (item.entityType === 'wengine')
    return <WEngineReferencePanel key={item.stableId} stableId={item.stableId} />
  if (item.entityType === 'bangboo')
    return (
      <BangbooReferencePanel
        key={`${item.stableId}:${additionalAbilityLevel}`}
        stableId={item.stableId}
        initialStar={additionalAbilityLevel}
      />
    )
  if (item.entityType !== 'drive_disc_set') return null
  const set = currentDriveDiscRecommendationCatalog.find((entry) => entry.id === item.stableId)
  if (!set) return null
  const title = t('warehouse.drawer.setEffects')
  const facts = [
    [locale === 'en' ? t('warehouse.drawer.twoPiece') : '2件套', set.twoPieceEffect],
    [
      locale === 'en' ? t('warehouse.drawer.fourPiece') : '4件套',
      discFourPieceText(set.id, set.fourPieceEffect),
    ],
  ] as const
  return (
    <section className="editor-section catalog-reference" aria-label={title}>
      <h3>{title}</h3>
      <dl className="catalog-reference__facts">
        {facts.map(([label, effect]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              <EffectDescription text={copy(effect)} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
