import publicDriveDiscData from '../data/drive-disc-data.v1.json'
import { getCandidateSetLabels, getCandidateStatLabels } from '../application/publicCandidateLabels'
import { publicAssetDiscSetById } from '../application/publicAssetCatalog'
import { getCurrentReleasedIdentity } from '../gameDataPacks/currentReleasedIdentityMap'
import type { DriveDisc, StatKey } from '../domain/schemas'
import { publicScannerSetIdentities } from '../application/publicScannerCatalog'
import { currentGameDataSelection } from '../gameDataPacks/currentGameDataSelection'
import { getAppLocale } from '../i18n/locale'

/**
 * Player-facing driver-disc facts with no private rules, weights or warehouse analysis. The desktop
 * build passes its own validated manifest rules into the same functions, so both builds share one
 * implementation of the value math and the set-name resolution.
 */
export type DiscStatRules = {
  maxLevelByRarity: Record<string, number>
  mainStatBaseByRarity: Record<string, { stat: string; unit?: string; baseValue: number }[]>
  subStatStepsByRarity: Record<string, { stat: string; unit?: string }[]>
}

const publicRules = (publicDriveDiscData as { rules?: DiscStatRules }).rules

export function formatDiscStatValue(
  stat: StatKey,
  value: number,
  prefix = '',
  rules = publicRules,
) {
  const unit = rules
    ? (Object.values(rules.mainStatBaseByRarity)
        .flat()
        .find((rule) => rule.stat === stat)?.unit ??
      Object.values(rules.subStatStepsByRarity)
        .flat()
        .find((rule) => rule.stat === stat)?.unit)
    : undefined
  const number = Number.isInteger(value) ? String(value) : String(Math.round(value * 100) / 100)
  return `${prefix}${number}${unit === 'percent' ? '%' : ''}`
}

export function displayDiscMainValueWithRules(
  disc: DriveDisc,
  rules: DiscStatRules | null | undefined,
) {
  const unknownLabel = getAppLocale() === 'en' ? 'Unknown' : '数值未知'
  if (!rules || !disc.rarity) return unknownLabel
  const rule = rules.mainStatBaseByRarity[disc.rarity]?.find((item) => item.stat === disc.mainStat)
  const maxLevel = rules.maxLevelByRarity[disc.rarity]
  if (!rule || !maxLevel) return unknownLabel
  return formatDiscStatValue(
    disc.mainStat,
    rule.baseValue * (1 + (3 * disc.level) / maxLevel),
    '',
    rules,
  )
}

export function displayDiscMainValue(disc: DriveDisc) {
  return displayDiscMainValueWithRules(disc, publicRules)
}

/**
 * One set-name resolution for every page. The desktop passes the adopted manifest name (and the
 * 3.1 equipment field where it exists) as `adoptedName`; the public build resolves from the
 * published display catalog and released identities only.
 */
export function resolveDriveDiscSetLabel(setId: string, adoptedName?: string | null) {
  const candidateLabel = getCandidateSetLabels([setId])[0]
  if (candidateLabel && !candidateLabel.includes('资料待补齐')) return candidateLabel
  if (adoptedName) return adoptedName
  const releasedIdentity = getCurrentReleasedIdentity(setId)
  if (releasedIdentity?.releaseState === 'released' && releasedIdentity.stableId.startsWith('set-'))
    return releasedIdentity.playerName
  return publicScannerSetIdentities.find((set) => set.id === setId)?.name ?? '未知套装'
}

export function displayDriveDiscSet(setId: string) {
  return resolveDriveDiscSetLabel(setId, publicAssetDiscSetById.get(setId)?.playerName)
}

export function discFourPieceText(setId: string, fallback = '') {
  if (setId !== 'set-phaethons-melody' || currentGameDataSelection.gameVersion !== '3.4')
    return fallback
  // The production skill config shares a duration parameter. The released
  // tooltip and independent buff timers establish the effective eight seconds.
  return fallback ? `${fallback}以太增伤同样持续8秒，两项增益各自刷新。` : ''
}

export function discMainStatLabel(disc: DriveDisc) {
  return getCandidateStatLabels([disc.mainStat], '主词条')[0] ?? '未知主词条'
}

export function discSubStatLabel(stat: StatKey) {
  return getCandidateStatLabels([stat], '副词条')[0] ?? '未知副词条'
}
