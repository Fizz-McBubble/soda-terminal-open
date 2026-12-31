import { Bookmark } from 'lucide-react'
import { showsPlanMark } from './catalogWorkspaceHelpers'
import { GameRank } from '../../GameRank'
import type { CSSProperties } from 'react'
import { VisualEntityImage } from '../../VisualEntityImage'
import { getAgentSignatureHex } from '../../share/agentSignatureColors'
import { preloadVisualEntityImage } from '../../../assets/visualEntityImageSource'
import { assetAttributeIcons } from '../../../application/publicAssetIdentityLabels'
import { useEntityLocalization, useI18n } from '../../../i18n'
import type { CatalogItem, CatalogKind, DiscItem } from './types'

function OfficialIcon({ id, name }: { id: string; name: string }) {
  return (
    <VisualEntityImage
      entityType="illustration"
      entityId={id}
      variant="icon"
      name={name}
      className="official-icon"
      compactFallback
    />
  )
}

const specialtyIcons: Record<string, string> = {
  armorer: 'specialty-armorer',
  anomaly: 'specialty-anomaly',
  damage: 'specialty-attack',
  defense: 'specialty-defense',
  rupture: 'specialty-rupture',
  stun: 'specialty-stun',
  support: 'specialty-support',
}

export function CatalogCard({
  kind,
  item,
  selected,
  facts,
  tabIndex,
  onFocus,
  onSelect,
}: {
  kind: Exclude<CatalogKind, 'discs'>
  item: CatalogItem
  selected: boolean
  facts: string
  tabIndex?: number
  onFocus?: () => void
  onSelect: () => void | Promise<void>
}) {
  const { locale, t } = useI18n()
  const { entityName, attributeLabel, specialtyLabel } = useEntityLocalization()
  const displayName = entityName(item.entityType, item.stableId, item.playerName)
  const preloadDetailAvatar = () => {
    if (kind !== 'agents') return
    void preloadVisualEntityImage({
      entityType: 'agent',
      entityId: item.stableId,
      slotId: 'agent.square-avatar',
      consumer: 'assets.editor',
    })
  }
  const attribute = item.attribute ? assetAttributeIcons[item.attribute] : undefined
  const resolvedAttributeLabel = item.attribute
    ? locale === 'en'
      ? attributeLabel(item.attribute)
      : (attribute?.label ?? attributeLabel(item.attribute))
    : null
  const resolvedSpecialtyLabel = item.specialty ? specialtyLabel(item.specialty) : null
  const separator = locale === 'en' ? ', ' : '，'
  const accessibleName = [
    displayName,
    facts,
    kind === 'agents' && resolvedAttributeLabel
      ? t('assets.card.attributeSuffix', { label: resolvedAttributeLabel })
      : null,
    (kind === 'agents' || kind === 'wengines') &&
    item.specialty &&
    specialtyIcons[item.specialty] &&
    resolvedSpecialtyLabel
      ? t('assets.card.specialtySuffix', { label: resolvedSpecialtyLabel })
      : null,
  ]
    .filter(Boolean)
    .join(separator)
  const agentSigStyle =
    kind === 'agents'
      ? ({ '--agent-sig': getAgentSignatureHex(item.stableId) } as CSSProperties)
      : undefined
  return (
    <button
      className={`object-card${kind === 'agents' ? ' agent' : kind === 'wengines' ? ' wengine' : kind === 'bangboos' ? ' bangboo' : ''}`}
      data-rarity={item.rarity ?? undefined}
      data-agent-element={kind === 'agents' ? (item.attribute ?? undefined) : undefined}
      data-portrait={kind === 'agents' ? item.stableId : undefined}
      style={agentSigStyle}
      role="option"
      aria-selected={selected}
      aria-label={accessibleName}
      tabIndex={tabIndex}
      title={facts ? `${displayName} · ${facts}` : displayName}
      onPointerEnter={preloadDetailAvatar}
      onFocus={() => {
        preloadDetailAvatar()
        onFocus?.()
      }}
      onClick={() => {
        void onSelect()
      }}
    >
      <VisualEntityImage
        entityType={item.entityType}
        entityId={item.stableId}
        slotId={
          kind === 'agents'
            ? 'agent.factual-card'
            : kind === 'wengines'
              ? 'wengine.catalog-card'
              : 'bangboo.catalog-card'
        }
        consumer="assets.catalog"
        name={displayName}
        className="object-image"
        compactFallback
      />
      <span className="object-card__details">
        {item.rarity ? (
          <span className="badge left">
            <GameRank rank={item.rarity} />
          </span>
        ) : null}
        <span className="card-name" style={facts ? undefined : { bottom: 5 }}>
          {displayName}
        </span>
        {facts ? <span className="card-state">{facts}</span> : null}
        {kind === 'agents' && (item.attribute || item.specialty) && (
          <span className="icon-stack" aria-label={t('assets.card.attributeAndSpecialtyAria')}>
            {attribute?.id && resolvedAttributeLabel ? (
              <OfficialIcon
                id={attribute.id}
                name={t('assets.card.attributeSuffix', { label: resolvedAttributeLabel })}
              />
            ) : resolvedAttributeLabel ? (
              <span
                className="official-icon"
                aria-label={t('assets.card.attributeSuffix', { label: resolvedAttributeLabel })}
                style={{ fontSize: 10, width: 24, lineHeight: '18px', textAlign: 'center' }}
              >
                {resolvedAttributeLabel}
              </span>
            ) : null}
            {item.specialty && specialtyIcons[item.specialty] && resolvedSpecialtyLabel && (
              <OfficialIcon
                id={specialtyIcons[item.specialty]}
                name={t('assets.card.specialtySuffix', { label: resolvedSpecialtyLabel })}
              />
            )}
          </span>
        )}
        {kind === 'wengines' &&
          item.specialty &&
          specialtyIcons[item.specialty] &&
          resolvedSpecialtyLabel && (
            <span
              className="icon-stack single"
              aria-label={t('assets.card.applicableSpecialtyAria')}
            >
              <OfficialIcon
                id={specialtyIcons[item.specialty]}
                name={t('assets.card.specialtySuffix', { label: resolvedSpecialtyLabel })}
              />
            </span>
          )}
      </span>
    </button>
  )
}

export function DiscEquippedAvatar({
  agent,
  compact = false,
}: {
  agent: NonNullable<DiscItem['equippedAgent']>
  compact?: boolean
}) {
  const { locale } = useI18n()
  const { agentName } = useEntityLocalization()
  const name = agentName(agent.id, agent.name)
  return (
    <span
      className="disc-equipped-avatar"
      title={locale === 'en' ? 'Equipped by ' + name : '当前装备：' + name}
    >
      <VisualEntityImage
        entityType="agent"
        entityId={agent.id}
        name={name}
        {...(compact
          ? { variant: 'square_avatar' }
          : { slotId: 'agent.square-avatar', consumer: 'assets.editor' })}
        compactFallback
      />
    </span>
  )
}

export function DiscPlanMark() {
  return <Bookmark size={16} fill="currentColor" aria-hidden="true" />
}

export function DiscCard({
  item,
  selected,
  bulk,
  checked,
  tabIndex,
  onFocus,
  onSelect,
}: {
  item: DiscItem
  selected: boolean
  bulk: boolean
  checked: boolean
  tabIndex?: number
  onFocus?: () => void
  onSelect: () => void
}) {
  const { locale, t } = useI18n()
  const { agentName, driveDiscSetName } = useEntityLocalization()
  const setDisplayName = driveDiscSetName(item.set.stableId, item.set.playerName)
  const equipped = item.protections.includes('equipped')
  const planned = item.protections.includes('planned')
  const protectionLabels = [
    ...(item.equippedAgent
      ? [
          locale === 'en'
            ? `Equipped by ${agentName(item.equippedAgent.id, item.equippedAgent.name)}`
            : `当前装备：${item.equippedAgent.name}`,
        ]
      : equipped
        ? [t('assets.card.protection.equipped')]
        : []),
    ...(planned ? [t('assets.card.protection.planned')] : []),
  ]
  const rarityLabel = item.rarity
    ? t('assets.card.rarityRank', { rarity: item.rarity })
    : t('assets.card.rarityUnconfirmed')
  const slotFull = t('assets.card.slotFull', { slot: item.slot })
  const levelText = t('assets.card.levelLabel', { level: item.level })
  const separator = locale === 'en' ? ', ' : '，'
  return (
    <button
      className={`object-card disc${bulk ? ' is-bulk' : ''}`}
      data-rarity={item.rarity ?? undefined}
      role="option"
      aria-selected={bulk ? undefined : selected}
      aria-checked={bulk ? checked : undefined}
      tabIndex={tabIndex}
      aria-label={[setDisplayName, rarityLabel, slotFull, levelText, ...protectionLabels].join(
        separator,
      )}
      title={`${setDisplayName} · ${rarityLabel} · ${slotFull} · ${levelText}`}
      onFocus={onFocus}
      onClick={onSelect}
    >
      {bulk && (
        <span className="disc-select" aria-hidden="true">
          {checked ? '✓' : ''}
        </span>
      )}
      <VisualEntityImage
        entityType="drive_disc_set"
        entityId={item.set.stableId}
        name={setDisplayName}
        className="object-image"
        slotId="drive-disc-set.icon"
        consumer="assets.catalog"
      />

      <span className="disc-fact disc-rarity" aria-hidden="true">
        {item.rarity ? (
          <GameRank rank={item.rarity} label={locale === 'en' ? item.rarity : rarityLabel} />
        ) : (
          t('assets.card.rarityUnknown')
        )}
      </span>
      <span className="disc-fact disc-slot" aria-hidden="true">
        {t('assets.card.slotShort', { slot: item.slot })}
      </span>
      <span className="disc-fact disc-level" aria-hidden="true">
        +{item.level}
      </span>
      {item.equippedAgent && !bulk ? (
        <DiscEquippedAvatar agent={item.equippedAgent} compact />
      ) : !bulk && showsPlanMark(item) ? (
        <span
          className="disc-protection"
          aria-hidden="true"
          title={t('assets.card.protection.planned')}
        >
          <DiscPlanMark />
        </span>
      ) : null}
    </button>
  )
}
