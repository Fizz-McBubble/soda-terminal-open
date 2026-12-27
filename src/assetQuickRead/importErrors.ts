import type { GlobalSnapshotRegion } from './gameRegion'
import contract from '../scanner/scanFeedback.contract.json'

export type AssetQuickReadImportCode =
  | 'import_review_required'
  | 'import_recovery_limit_reached'
  | 'import_snapshot_reused'
  | 'import_snapshot_invalid'
  | 'import_snapshot_update_required'
  | 'import_data_unavailable'
  | 'import_preflight_failed'
  | 'import_identity_conflict'
  | 'import_snapshot_stale'
  | 'import_scope_changed'
  | 'import_account_changed'
  | 'import_conservation_failed'
  | 'import_restore_unavailable'
  | 'import_restore_conflict'
  | 'import_restore_conservation_failed'

type IdentityConflictReason =
  | 'snapshot_instance_invalid'
  | 'existing_instance_conflict'
  | 'new_instance_collision'
  | 'ambiguous_legacy_match'
  | 'snapshot_agent_alias'
  | 'roster_agent_alias'
  | 'unresolved_equipped_disc'
  | 'retained_equipment_conflict'

/** Never include local explanations or identifiers in a diagnostic. */
export class AssetQuickReadImportError extends Error {
  readonly diagnosticCode: AssetQuickReadImportCode
  readonly identityReason?: IdentityConflictReason
  constructor(
    diagnosticCode: AssetQuickReadImportCode,
    message: string,
    identityReason?: IdentityConflictReason,
  ) {
    super(message)
    this.diagnosticCode = diagnosticCode
    if (diagnosticCode === 'import_identity_conflict' && identityReason)
      this.identityReason = identityReason
  }
}

export class PendingAssetResultChangedError extends AssetQuickReadImportError {
  constructor() {
    super('import_scope_changed', '待导入结果已变化，请重新核对，未写入账户。')
  }
}

export class AssetQuickReadRegionError extends AssetQuickReadImportError {
  readonly accountRegion: GlobalSnapshotRegion | 'CN'
  readonly fileRegion: GlobalSnapshotRegion | 'CN'
  constructor(accountRegion: GlobalSnapshotRegion | 'CN', fileRegion: GlobalSnapshotRegion | 'CN') {
    super('import_scope_changed', '区服与此前的快读记录不同，请切换到对应的本机账户。')
    this.accountRegion = accountRegion
    this.fileRegion = fileRegion
  }
}

// Only a known blocking rule can leave this device, never the raw field or value.
export class AssetReviewError extends AssetQuickReadImportError {
  readonly reviewReason?: string
  constructor(issues: readonly { code: string }[]) {
    super('import_review_required', '读取结果未通过检查，未写入目标账户。')
    const first = issues[0]?.code
    if (first && contract.assetQuickRead.evidenceEnums.reviewReason.includes(first))
      this.reviewReason = first
  }
}
