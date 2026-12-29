import type { AccountRoster } from '../../../assault/types'
import type { DiscOrderKey } from '../../../domain/discOrdering'

export type AssetTab = 'account' | 'agents' | 'wengines' | 'bangboos' | 'discs'
export type CatalogKind = Exclude<AssetTab, 'account'>

export type CatalogItem = {
  stableId: string
  entityType: 'agent' | 'wengine' | 'bangboo' | 'drive_disc_set'
  playerName: string
  rarity: string | null
  specialty: string | null
  attribute?: string | null
  supportsPotentialImage?: boolean
}

export type DiscItem = {
  stableId: string
  rarity?: 'S' | 'A' | 'B'
  set: CatalogItem
  slot: number
  level: number
  mainStat: string
  mainStatKey?: string
  importBatchId?: DiscOrderKey['importBatchId']
  importSource?: DiscOrderKey['importSource']
  mainValue?: string
  subStats: Array<{ stat: string; value: string; upgrades: number }>
  locked: boolean
  favorite: boolean
  tags: string[]
  equippedAgent?: { id: string; name: string }
  protections: Array<'locked' | 'favorite' | 'equipped' | 'planned'>
  revision: string
}

export type AgentDraft = Pick<
  AccountRoster['agents'][number],
  | 'owned'
  | 'level'
  | 'ascension'
  | 'mindscape'
  | 'potentialImage'
  | 'manualProgression'
  | 'skillLevels'
  | 'wEngineCopyId'
  | 'progressionManuallySet'
> & {
  wEngineCatalogId?: string | null
  wEngineLevel?: number | null
  wEngineLevelManuallySet?: boolean
  wEngineAscension?: number | null
  wEngineAscensionManuallySet?: boolean
  wEngineRefinement?: number | null
  wEngineRefinementManuallySet?: boolean
}
/** Read-only catalog context; changing a viewing level never edits this draft. */
export type AgentReferenceProgress = Pick<AgentDraft, 'skillLevels' | 'potentialImage'> & {
  mindscape?: number | null
}
export type CatalogReferenceProps = {
  item: CatalogItem
  additionalAbilityLevel?: number
  agentView?: 'full' | 'skills'
  agentProgress?: AgentReferenceProgress
}
export type BangbooDraft = Pick<
  AccountRoster['bangboos'][number],
  'owned' | 'level' | 'stars' | 'starsManuallySet' | 'skillLevel' | 'additionalAbilityLevel'
>
export type DiscDraft = Pick<DiscItem, 'locked' | 'favorite' | 'tags'>

export type TypedAssetSave =
  | { kind: 'agents'; stableId: string; baseRevision: string; draft: AgentDraft }
  | { kind: 'bangboos'; stableId: string; baseRevision: string; draft: BangbooDraft }
  | { kind: 'discs'; stableId: string; baseRevision: string; draft: DiscDraft }

export type BackupPreview = {
  fileName: string
  accountName: string
  exportedAt: string
  scope: string
  payload: unknown
  identity?: 'same_id' | 'same_name_different_id' | 'new_account'
  archived?: boolean
  replacementNotice?: string
  restoreDisplayName?: string
}

export type LocalAccountOption = {
  id: string
  displayName: string
}

export type AssetGoldenProps = {
  accountId: string
  accountName: string
  accountUpdatedAt: string
  accountOptions: LocalAccountOption[]
  catalog: Record<'agents' | 'wengines' | 'bangboos', CatalogItem[]>
  discs: DiscItem[]
  discCount?: number
  roster: AccountRoster
  initialTab?: AssetTab
  initialSelection?: Partial<Record<CatalogKind, string>>
  message?: string
  onNavigate: (destination: AssetTab) => void
  onPrimaryNavigate: (destination: string) => void
  onSelectAgent?: (agentId: string) => void
  onSave: (payload: TypedAssetSave) => Promise<string | null | void>
  onDeleteDiscs: (stableIds: string[], baseRevisions: Record<string, string>) => Promise<boolean>
  onCreateBackup: () => Promise<void>
  onInspectBackup: (file: File, input: unknown) => Promise<BackupPreview>
  incomingBackupFile?: File | null
  onIncomingBackupHandled?: () => void
  onOpenScanFile?: (file: File) => void
  onRestore: (preview: BackupPreview, beforeCommit?: () => void) => Promise<void>
  onSelectAccount: (accountId: string) => Promise<void>
  onRenameAccount: (accountId: string, displayName: string, expectedName: string) => Promise<void>
  onDeleteAccount: (accountId: string) => Promise<boolean>
  onRestoreAcceptanceAccount?: () => Promise<void>
}
