import { formatDevelopmentEntityText, getAgentSpecialtyLabel } from '../i18n/localizedRosterNames'
import wEngineCatalog from '../assault/data/wEngineCatalog.3.0.json'
import { currentAssetProjection } from '../gameDataPacks/currentAssetProjection'
import { getRemielleEquipmentField } from '../gameDataPacks/gameData31RemielleEquipmentIntake'

export function wEngineVisual(name: string) {
  const current = currentAssetProjection.wEngines.find((item) => item.playerName === name)
  if (current) return { entityId: current.stableId, name: current.playerName }
  const catalog = wEngineCatalog.items.find((item) => item.name === name)
  return catalog ? { entityId: catalog.id, name: catalog.name } : undefined
}

export function remielleSignatureBonus() {
  const stats = getRemielleEquipmentField('wengine-14158.stats.lv60')?.value
  const passive = getRemielleEquipmentField('wengine-14158.passive.refinement_p1')?.value
  if (!stats || typeof stats !== 'object' || Array.isArray(stats)) return ''
  const statValues = stats as {
    baseAtk?: unknown
    secondary?: { stat?: unknown; value?: unknown }
  }
  const baseAttack =
    typeof statValues.baseAtk === 'number' ? `基础攻击力 ${statValues.baseAtk}` : null
  const attackPercent =
    statValues.secondary?.stat === 'atk_percent' && typeof statValues.secondary.value === 'number'
      ? `攻击力 ${statValues.secondary.value}%`
      : null
  const passiveValues =
    passive && typeof passive === 'object' && !Array.isArray(passive)
      ? (passive as { anomalyProficiency?: unknown })
      : null
  const anomalyProficiency =
    typeof passiveValues?.anomalyProficiency === 'number'
      ? `异常精通 +${passiveValues.anomalyProficiency}`
      : null
  return [baseAttack, attackPercent, anomalyProficiency].filter(Boolean).join(' · ')
}

export function engineRecommendation(engineDirection: string) {
  const current = currentAssetProjection.wEngines.find(
    (item) => item.stableId === engineDirection || item.playerName === engineDirection,
  )
  const catalog = wEngineCatalog.items.find(
    (item) => item.id === engineDirection || item.name === engineDirection,
  )
  const name = current?.playerName ?? catalog?.name ?? formatDevelopmentEntityText(engineDirection)
  const rarity = current?.rarity ?? catalog?.rarity ?? null
  const specialty = current?.specialty ?? catalog?.specialty ?? null
  return {
    name,
    rarity,
    bonus: specialty ? `适配特性：${getAgentSpecialtyLabel(specialty)}` : '',
    visual: current
      ? { entityId: current.stableId, name: current.playerName }
      : catalog
        ? { entityId: catalog.id, name: catalog.name }
        : undefined,
  }
}

export type WorkbenchEngineRecommendation = {
  tier: '推荐' | '首选' | '替代' | '下位' | '候选方向'
  name: string
  bonus: string
  visual?: { entityId: string; name: string }
  isCurrent?: boolean
}

export function resolveWorkbenchRecommendedEngines({
  agentId,
  resolution,
  directions = [],
}: {
  agentId: string
  resolution: {
    current?: { name: string; engineId: string } | null
    recommendedPrimary?: { name: string; engineId: string } | null
    recommendedAlternatives?: Array<{ name: string; engineId: string }>
  }
  directions?: readonly string[]
}): WorkbenchEngineRecommendation[] {
  const rawList = [
    ...(resolution.recommendedPrimary ? [resolution.recommendedPrimary] : []),
    ...(resolution.recommendedAlternatives ?? []),
  ].filter(
    (entry, index, entries) =>
      entries.findIndex((candidate) => candidate.engineId === entry.engineId) === index,
  )

  const currentId = resolution.current?.engineId
  const currentName = resolution.current?.name

  const mapped = rawList.map((entry, index) => {
    const engine = engineRecommendation(entry.engineId)
    const isCurrent = Boolean(
      (currentId && (engine.visual?.entityId === currentId || engine.name === currentName)) ||
      (currentName && engine.name === currentName),
    )
    return {
      // Position and rarity do not establish a lower tier. Only an explicit
      // source tier for this exact option may use that stronger comparison.
      tier:
        index === 0
          ? ('推荐' as const)
          : directions.some((direction) => {
                const match = /^(?:下位|低配|过渡)\s*[：:]\s*(.+)$/.exec(direction.trim())
                return (
                  match?.[1]?.trim() === engine.name ||
                  match?.[1]?.trim() === engine.visual?.entityId
                )
              })
            ? ('下位' as const)
            : ('替代' as const),
      name: engine.name,
      bonus: agentId === 'agent-remielle' && index === 0 ? remielleSignatureBonus() : engine.bonus,
      visual: engine.visual ?? wEngineVisual(engine.name),
      isCurrent,
    }
  })

  return mapped
}
