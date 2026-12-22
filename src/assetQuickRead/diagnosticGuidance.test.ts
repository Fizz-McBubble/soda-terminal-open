import { expect, it } from 'vitest'
import { assetFailureGuidance } from './diagnosticGuidance'

it('distinguishes a missing capture file or device from insufficient resources', () => {
  const evidence = { nativeErrorCode: 2 }
  expect(assetFailureGuidance('capture_open_failed', evidence)?.nextAction).toContain(
    '修复资产快读',
  )
  expect(assetFailureGuidance('capture_open_failed', evidence, 'en')?.problem).toContain(
    'file or device',
  )
  expect(assetFailureGuidance('capture_receive_failed', evidence)?.problem).not.toContain(
    '文件或设备',
  )
})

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
