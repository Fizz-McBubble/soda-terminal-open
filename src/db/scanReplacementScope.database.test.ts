import { afterEach, beforeEach, expect, it } from 'vitest'
import { createEmptyRoster } from '../assault/catalog'
import { sampleDiscs } from '../evaluation/fixtures'
import { assessScanImportItem, createScanBatchManifest } from '../domain/scanImportStaging'
import {
  armAccountScanReviewImport,
  importReadyAccountScanStaging,
  preflightAccountScanReviewBatch,
  replaceReadyAccountScanStaging,
  stageAccountPaddleScanImport,
} from './accountScanImport'
import { SodaDatabase } from './databaseCore'
import { context, fixture, now } from './scanManualCalibration.testFixture'

const accountId = 'scope-test'
let db: SodaDatabase

beforeEach(async () => {
  db = new SodaDatabase(`scan-scope-${crypto.randomUUID()}`)
  await db.open()
  await db.accounts.add({
    id: accountId,
    displayName: 'Scope test',
    createdAt: now,
    updatedAt: now,
    isDefault: false,
    status: 'active',
    source: 'manual',
  })
  await db.settings.put({ key: 'active-account-id', value: accountId })
  await db.accountRosters.put({
    accountId,
    roster: createEmptyRoster(now),
    updatedAt: now,
    source: 'manual',
  })
  await db.accountDriveDiscs.put({
    ...sampleDiscs.potentialCandidate,
    id: 'original',
    rarity: 'S',
    accountId,
    scopedId: `${accountId}:original`,
    sourceLegacyId: null,
    migratedAt: null,
  })
})

afterEach(async () => {
  await db.delete()
})

function scan(config: string) {
  const { input, item, candidate } = fixture()
  const ready = assessScanImportItem(
    {
      ...item,
      candidate: {
        ...candidate,
        subStats: candidate.subStats.map((stat) => ({ ...stat, confidence: 'high' as const })),
      },
      fields: {},
    },
    context,
  )
  expect(ready.state).toBe('ready')
  const manifest = createScanBatchManifest(input.batch, [ready], {
    expectedTotal: 1,
    gameVersion: context.dataVersion,
    scanConfigIdentity: config,
  })
  return { ...input, batch: { ...input.batch, manifest }, items: [ready] }
}

const full = 'zzz-scanner-next-1.0.49-r10c-ppocrv6'
const partial = full + ':incremental-prefix:30'
const replace = () =>
  replaceReadyAccountScanStaging(
    accountId,
    'manual-batch',
    { ...context, gameDataVersion: context.dataVersion, now },
    'replace_current_account_discs',
    db,
  )

async function prepare(config: string) {
  await stageAccountPaddleScanImport(accountId, scan(config), db)
  const review = await preflightAccountScanReviewBatch(accountId, 'manual-batch', context, db)
  expect(review.complete).toBe(true)
  await armAccountScanReviewImport(accountId, 'manual-batch', db)
}

const snapshot = async () =>
  Promise.all([
    db.accountDriveDiscs.toArray(),
    db.accountRosters.toArray(),
    db.accountPlanningDrafts.toArray(),
    db.accountScanImportBatches.toArray(),
    db.accountScanImportItems.toArray(),
    db.settings.toArray(),
  ])

it.each([partial, full + ':incremental-prefix:0', full + ':incremental-prefix:bad'])(
  'rejects partial files before saving a draft (%s)',
  async (config) => {
    const before = await snapshot()
    await expect(stageAccountPaddleScanImport(accountId, scan(config), db)).rejects.toThrow(/补扫/)
    expect(await snapshot()).toEqual(before)
  },
)

async function restoreConfirmedPartial() {
  await prepare(full)
  const [batch] = await db.accountScanImportBatches.toArray()
  const items = await db.accountScanImportItems.toArray()
  const manifest = createScanBatchManifest(batch!, items, {
    expectedTotal: items.length,
    gameVersion: context.dataVersion,
    scanConfigIdentity: partial,
  })
  await db.accountScanImportBatches.put({ ...batch!, manifest })
}

it('preserves an older partial draft and the warehouse even after prior confirmation', async () => {
  await restoreConfirmedPartial()
  const before = await snapshot()
  await expect(
    preflightAccountScanReviewBatch(accountId, 'manual-batch', context, db),
  ).rejects.toThrow(/补扫/)
  await expect(armAccountScanReviewImport(accountId, 'manual-batch', db)).rejects.toThrow(/补扫/)
  await expect(replace()).rejects.toThrow(/补扫/)
  expect(await snapshot()).toEqual(before)
})

it('does not present an old partial scan as a complete first inventory', async () => {
  await db.accountDriveDiscs.delete(accountId + ':original')
  await restoreConfirmedPartial()
  const before = await snapshot()
  await expect(
    importReadyAccountScanStaging(
      accountId,
      'manual-batch',
      {
        ...context,
        gameDataVersion: context.dataVersion,
        now,
      },
      db,
    ),
  ).rejects.toThrow(/补扫/)
  expect(await snapshot()).toEqual(before)
})

it('allows the same reviewed record from a confirmed full scan', async () => {
  await prepare(full)
  await replace()
  const discs = await db.accountDriveDiscs.toArray()
  expect(discs).toHaveLength(1)
  expect(discs[0]!.id).not.toBe('original')
})
