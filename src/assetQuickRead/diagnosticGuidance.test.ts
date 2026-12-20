import { expect, it } from 'vitest'
import { assetFailureGuidance } from './diagnosticGuidance'

it('distinguishes saved equipment from ambiguous copies without exposing any IDs', () => {
  expect(
    assetFailureGuidance(
      'import_identity_conflict',
      { identityReason: 'retained_equipment_conflict' },
      'en',
    )?.problem,
  ).toContain('owners')
  expect(
    assetFailureGuidance('import_identity_conflict', { identityReason: 'ambiguous_legacy_match' })
      ?.nextAction,
  ).toContain('新建账户')
  expect(
    assetFailureGuidance('import_identity_conflict', { identityReason: 'roster_agent_alias' })
      ?.problem,
  ).toContain('代理人')
  expect(assetFailureGuidance('import_identity_conflict', { identityReason: 'unknown' })).toEqual(
    assetFailureGuidance('import_identity_conflict'),
  )
})
