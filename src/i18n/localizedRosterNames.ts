import {
  agentCatalog,
  bangbooCatalog,
  formatDevelopmentEntityText as formatDevelopmentEntityTextBase,
  getAgentName as getAgentNameZh,
  getAgentSpecialtyLabel as getAgentSpecialtyLabelZh,
  getBangbooName as getBangbooNameZh,
  getPlayerEntityName as getPlayerEntityNameZh,
} from '../application/publicRosterNames'
import {
  teamPrimaryOutputKindLabels,
  type TeamPrimaryOutputKind,
} from '../domain/teamOutputKindPresentation'
import { resolveCurrentReleasedIdentity } from '../gameDataPacks/currentReleasedIdentityMap'
import {
  resolveAgentName,
  resolveBangbooName,
  resolveDriveDiscSetName,
  resolveSpecialtyLabel,
  resolveWEngineName,
} from './entityDictionary'
import { getAppLocale } from './locale'

export { agentCatalog, bangbooCatalog }

export function getAgentName(agentId: string): string {
  const zh = getAgentNameZh(agentId)
  if (zh === '未知代理人') return getAppLocale() === 'en' ? 'Unknown Agent' : zh
  return resolveAgentName(resolveCurrentReleasedIdentity(agentId), zh)
}

export function getBangbooName(bangbooId: string): string {
  const zh = getBangbooNameZh(bangbooId)
  if (zh === '未知邦布') return getAppLocale() === 'en' ? 'Unknown Bangboo' : zh
  return resolveBangbooName(resolveCurrentReleasedIdentity(bangbooId), zh)
}

export function getPlayerEntityName(id: string): string | undefined {
  const zh = getPlayerEntityNameZh(id)
  if (!zh) return undefined
  const stableId = resolveCurrentReleasedIdentity(id)
  if (stableId.startsWith('agent-')) return resolveAgentName(stableId, zh)
  if (stableId.startsWith('bangboo-')) return resolveBangbooName(stableId, zh)
  if (stableId.startsWith('set-')) return resolveDriveDiscSetName(stableId, zh)
  if (stableId.startsWith('wengine-')) return resolveWEngineName(stableId, zh)
  return zh
}

/** Some imported builds only stored the stable ID as a label. Keep actual edits intact. */
export function recordedWEngineLabel(
  id: string | null | undefined,
  recorded: string | null | undefined,
) {
  const name = recorded?.trim()
  if (name && name !== id) return name
  if (!id) return undefined
  return (
    (id.startsWith('wengine-') ? getPlayerEntityName(id) : undefined) ??
    (getAppLocale() === 'en' ? 'Unknown W-Engine' : '音擎名称待确认')
  )
}

export function formatDevelopmentEntityText(text: string): string {
  if (getAppLocale() !== 'en') return formatDevelopmentEntityTextBase(text)
  const idPattern = '(?:wengine|agent|bangboo|set)-[a-zA-Z0-9-]+'
  const missingName = (id: string) =>
    `Unknown ${id.startsWith('agent-') ? 'Agent' : id.startsWith('bangboo-') ? 'Bangboo' : id.startsWith('set-') ? 'Set' : 'W-Engine'}`
  const withoutAnnotations = text.replace(
    new RegExp(`[（(](${idPattern})[）)]`, 'g'),
    (_annotation, id: string, offset: number) => {
      const name = getPlayerEntityName(id)
      if (!name) return ` (${missingName(id)})`
      if (text.slice(0, offset).trimEnd().endsWith(name)) return ''
      return ` (${name})`
    },
  )
  return withoutAnnotations.replace(
    new RegExp(idPattern, 'g'),
    (id) => getPlayerEntityName(id) ?? missingName(id),
  )
}

export function getAgentSpecialtyLabel(value: string | null | undefined): string {
  if (getAppLocale() === 'en') {
    if (!value) return 'Unknown'
    return resolveSpecialtyLabel(value, 'en')
  }
  return getAgentSpecialtyLabelZh(value)
}

const teamPrimaryOutputKindLabelsEn: Record<TeamPrimaryOutputKind, string> = {
  direct_damage: 'Direct DMG',
  attribute_anomaly: 'Anomaly',
  rupture: 'Rupture',
  aftershock: 'Aftershock',
  sharp: 'Armorer',
}

export function getTeamPrimaryOutputKindLabel(kind: TeamPrimaryOutputKind): string {
  return getAppLocale() === 'en'
    ? teamPrimaryOutputKindLabelsEn[kind]
    : teamPrimaryOutputKindLabels[kind]
}
