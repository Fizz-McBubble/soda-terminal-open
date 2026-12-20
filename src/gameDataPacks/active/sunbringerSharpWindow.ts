import { getCurrentWEngineStaticData } from '../currentWEngineStaticCatalog'
import { currentVersionProjection } from '../currentVersionProjection'

// Polar Day at Core F, in the EX / combat-entry window of Dragonfire Mirage.
// Use the actual refinement table. Other engines may convert excess CRIT differently.
export function sunbringerSharpWindow(engineId: string, refinement: number) {
  if (currentVersionProjection.gameVersion !== '3.4') return undefined
  if (engineId === 'wengine-13017') return { critRate: 40, fireBonus: 0 }
  if (engineId !== 'wengine-14160') return undefined
  const params = getCurrentWEngineStaticData(engineId)?.passiveParameterTable.find(
    (row) => row.refinement === refinement,
  )?.params
  if (!params || params.length !== 3 || !params.every(Number.isFinite)) return undefined
  return { critRate: 40 + params[0]! * 100, fireBonus: params[1]! * 100 }
}

export function sunbringerSetCrit(primary: string, defense: number) {
  if (primary === 'set-34300') return 12
  if (primary === 'set-34200') return defense >= 1800 ? 16 : 0
  return undefined
}
