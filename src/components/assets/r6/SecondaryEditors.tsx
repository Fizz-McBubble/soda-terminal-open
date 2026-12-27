import { useRef } from 'react'
import { useChangedValueHighlight } from '../../../motion/useChangedValueHighlight'
import { VisualEntityImage } from '../../VisualEntityImage'
import { CatalogReferencePanel } from './CatalogReference'
import { getAgentName, getAgentSpecialtyLabel } from '../../../i18n/localizedRosterNames'
import { Identity } from './EditorShared'
import { DiscEquippedAvatar } from './Cards'
import type { AssetGoldenProps, CatalogItem, DiscItem } from './types'
import { useEntityLocalization, useI18n } from '../../../i18n'

export function WEngineEditor({ props, item }: { props: AssetGoldenProps; item: CatalogItem }) {
  const { locale, t } = useI18n()
  const { agentName, specialtyLabel } = useEntityLocalization()
  const users = props.roster.agents.filter(
    (agent) =>
      props.accountId !== 'no-account' && agent.owned && agent.wEngineDetails.id === item.stableId,
  )
  const resolvedSpecialty =
    locale === 'en' ? specialtyLabel(item.specialty) : getAgentSpecialtyLabel(item.specialty)
  return (
    <>
      {Identity(
        item,
        `${t('assets.card.rarityRank', { rarity: item.rarity ?? '' })} · ${resolvedSpecialty}`,
        users.length ? t('assets.editor.scopeInUse') : t('assets.editor.scopeCatalogPreview'),
      )}
      <CatalogReferencePanel item={item} />
      {users.length > 0 && (
        <section className="editor-section" aria-label={t('assets.editor.wengineUsersAria')}>
          <h3>{t('assets.editor.wengineUsersTitle')}</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {users.map((agent) => {
              const zhName =
                props.catalog.agents.find((entry) => entry.stableId === agent.agentId)
                  ?.playerName ?? getAgentName(agent.agentId)
              const name = agentName(agent.agentId, zhName)
              return (
                <span key={agent.agentId} title={name} className="engine-user-avatar">
                  <VisualEntityImage
                    entityType="agent"
                    entityId={agent.agentId}
                    slotId="agent.square-avatar"
                    consumer="assets.editor"
                    name={name}
                  />
                </span>
              )
            })}
          </div>
        </section>
      )}
    </>
  )
}

export function BangbooEditor({ item }: { props: AssetGoldenProps; item: CatalogItem }) {
  const { t } = useI18n()
  return (
    <div className="bangboo-editor">
      <div className="bangboo-editor__content">
        <div className="asset-editor-heading">
          {Identity(
            item,
            t('assets.editor.bangbooMeta', { rarity: item.rarity ?? '' }),
            t('assets.editor.scopeCatalogPreview'),
          )}
        </div>
        <CatalogReferencePanel item={item} additionalAbilityLevel={1} />
      </div>
    </div>
  )
}
export function DiscEditor({ item }: { props: AssetGoldenProps; item: DiscItem }) {
  const { t } = useI18n()
  const { displayStatLabel } = useEntityLocalization()
  const hasEquipped = item.protections.includes('equipped')
  const hasPlanned = item.protections.includes('planned')
  const statsRef = useRef<HTMLElement>(null)
  useChangedValueHighlight({
    scope: statsRef,
    values: {
      main: JSON.stringify([item.mainStatKey, item.mainStat, item.mainValue]),
      ...Object.fromEntries(
        item.subStats.map((stat) => [stat.stat, JSON.stringify([stat.upgrades, stat.value])]),
      ),
    },
  })
  return (
    <>
      <div className="asset-editor-heading asset-editor-heading--disc">
        {Identity(
          item.set,
          `${item.rarity ? t('assets.card.rarityRank', { rarity: item.rarity }) : t('assets.card.rarityUnconfirmed')} · ${t('assets.card.slotFull', { slot: item.slot })} · +${item.level}`,
          undefined,
          item.slot,
        )}
        {item.equippedAgent && <DiscEquippedAvatar agent={item.equippedAgent} />}
      </div>
      {item.rarity !== 'S' && <p>{t('assets.editor.discNonSNote')}</p>}
      <CatalogReferencePanel item={item.set} />
      <section ref={statsRef} className="editor-section disc-editor-stats">
        <h3>{t('assets.editor.discStatsTitle')}</h3>
        <div className="main-stat" data-motion-value-key="main">
          <span>
            {t('assets.editor.discMainStatPrefix')}
            <strong>{displayStatLabel(item.mainStat, { statKey: item.mainStatKey })}</strong>
          </span>
          {item.mainValue && <strong>{item.mainValue}</strong>}
        </div>
        <dl className="stats">
          {item.subStats.map((stat) => (
            <div key={stat.stat} data-motion-value-key={stat.stat}>
              <dt>
                <strong>{displayStatLabel(stat.stat)}</strong>
                <em>+{stat.upgrades}</em>
              </dt>
              <dd>{stat.value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="editor-section">
        {hasEquipped || hasPlanned ? (
          <p className="inventory-protection-note">
            {hasEquipped && hasPlanned
              ? t('assets.editor.discProtectedBoth')
              : hasEquipped
                ? t('assets.editor.discProtectedEquipped')
                : t('assets.editor.discProtectedPlanned')}
          </p>
        ) : null}
      </section>
    </>
  )
}
