/**
 * Incremental Drive Disc formula overlay for post-3.3 live releases (3.4+).
 * Registered under src/gameDataPacks/active/ without version-suffixed filenames per version:guard.
 * Base 3.2 GO generated catalog remains untouched; two-piece modifiers are strictly bound to
 * frozen Nanoka 3.4 live records.
 */
import type { DriveDiscImportSetIdentity } from '../../domain/discImport'
import { currentGameDataSelection } from '../currentGameDataSelection'

export type ActiveDriveDiscOverlayItem = Readonly<{
  stableId: string
  gameId: string
  upstreamKey: string
  playerName: string
  englishName: string
  version: string
  twoPieceModifiers: readonly Readonly<{
    stat: string
    value: number
  }>[]
  twoPieceText: string
  fourPieceText: string
  fourPieceFormula: Readonly<{
    status: 'wrap_or_adapt'
    path: string
    sha256: string
    todoMarkers: readonly string[]
  }>
}>

export const activeDriveDiscOverlayItems: readonly ActiveDriveDiscOverlayItem[] = Object.freeze([
  {
    stableId: 'set-34300',
    gameId: '34300',
    upstreamKey: 'MonumentOfTheStar',
    playerName: '星之碑',
    englishName: 'Monument of the Star',
    version: '3.4',
    twoPieceModifiers: Object.freeze([{ stat: 'def_', value: 0.16 }]),
    twoPieceText: '防御力+16%。',
    fourPieceText: '装备者的暴击率提升12%，装备者造成火属性锐化伤害时，无视敌人20%防御力。',
    fourPieceFormula: Object.freeze({
      status: 'wrap_or_adapt' as const,
      path: 'https://static.nanoka.cc/zzz/3.4/zh/equipment/34300.json',
      sha256: '31C45C0A52D03130F4A6850F9697E9F27A441D8989B4C7CB85B820B8708A7ED2',
      todoMarkers: Object.freeze(['fire_sharp_def_ignore_20_pending_combat_engine']),
    }),
  },
  {
    stableId: 'set-34400',
    gameId: '34400',
    upstreamKey: 'BloodwingNocturne',
    playerName: '赤翼夜曲',
    englishName: 'Bloodwing Nocturne',
    version: '3.4',
    twoPieceModifiers: Object.freeze([{ stat: 'enerRegen_', value: 0.2 }]),
    twoPieceText: '能量自动回复+20%。',
    fourPieceText:
      '装备者暴击伤害提升30%，攻击造成的失衡值提升5%。装备者为[击破]角色时，发动[强化特殊技]或[连携技]时若自身暴击率大于等于50%，会使全队角色造成的锐化伤害提升8%，持续25秒，重复触发时刷新持续时间，该效果全队唯一。',
    fourPieceFormula: Object.freeze({
      status: 'wrap_or_adapt' as const,
      path: 'https://static.nanoka.cc/zzz/3.4/zh/equipment/34400.json',
      sha256: 'BF12D0B3A985421FC43FFED57FC8243B4115F22D1B5761E2B31DD9FC58279106',
      todoMarkers: Object.freeze(['stun_crit50_team_sharp_dmg_8_pending_combat_engine']),
    }),
  },
])

export const activeDiscImportSetIdentities: DriveDiscImportSetIdentity[] =
  activeDriveDiscOverlayItems
    .filter((set) => currentGameDataSelection.gameVersion.localeCompare(set.version, 'en', { numeric: true }) >= 0)
    .map((set) => ({
      id: set.stableId,
      name: set.playerName,
      aliases: [set.playerName, set.englishName, set.upstreamKey],
      effectStatus: 'candidate',
    }))
