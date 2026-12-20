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
