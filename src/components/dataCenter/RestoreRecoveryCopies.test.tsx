import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  countRestoreRecoveries,
  readRestoreRecoveryInventory,
  removeDamagedRestoreRecovery,
} from '../../accounts/restoreRecovery'
import {
  createQuickReadBeforeBackup,
  createAccountBackup,
  getAccountBackupFilename,
  type AccountBackup,
} from '../../accounts/backup'
import { removeSavedAssetQuickReadRecovery } from '../../assetQuickRead/accountImport'
import { contentHash } from '../../application/contentHash'
import { downloadJson } from './dataCenterTypes'
import { RestoreRecoveryCopies } from './RestoreRecoveryCopies'

const quickReads = vi.hoisted(() =>
  vi.fn(async (): Promise<{ key: string; updatedAt: string; value: unknown }[]> => []),
)
const quickKeys = vi.hoisted(() => vi.fn(async (): Promise<string[]> => []))

vi.mock('../../accounts/restoreRecovery', () => ({
  countRestoreRecoveries: vi.fn(),
  readRestoreRecoveryInventory: vi.fn(),
  removeDamagedRestoreRecovery: vi.fn(),
  removeSavedRestoreRecovery: vi.fn(),
  restoreRecoveryLimit: 10,
}))
vi.mock('../../accounts/backup', () => ({
  createAccountBackup: vi.fn(),
  createQuickReadBeforeBackup: vi.fn(),
  getAccountBackupFilename: vi.fn(),
}))
vi.mock('../../assetQuickRead/accountImport', () => ({
  assetQuickReadRecoveryLimit: 10,
  removeSavedAssetQuickReadRecovery: vi.fn(),
}))
vi.mock('../../db/databaseCore', () => ({
  database: {
    accountPreferences: {
      where: () => ({
        startsWith: (prefix: string) => ({
          primaryKeys: quickKeys,
          toArray: async () =>
            (await quickReads()).map((row) => ({ ...row, accountId: prefix.split(':')[0] })),
        }),
      }),
    },
  },
}))
vi.mock('./dataCenterTypes', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./dataCenterTypes')>()
  return { ...actual, downloadJson: vi.fn() }
})

describe('RestoreRecoveryCopies damaged records', () => {
  beforeEach(() => {
    quickReads.mockReset()
    quickKeys.mockReset()
    vi.mocked(countRestoreRecoveries).mockReset().mockResolvedValue(0)
    vi.mocked(readRestoreRecoveryInventory).mockReset()
    vi.mocked(downloadJson).mockReset()
    vi.mocked(removeDamagedRestoreRecovery).mockReset()
  })

  it('labels and downloads the exact raw record before fingerprint-confirmed removal', async () => {
    vi.mocked(countRestoreRecoveries).mockResolvedValue(1)
    const user = userEvent.setup()
    const rawValue = {
      key: 'backup-restore-recovery-v1-damaged',
      createdAt: 'invalid-date',
      scope: '损坏的合成恢复副本',
      backup: { synthetic: 'original-content' },
      backupHash: 'sha256:mismatch',
    }
    vi.mocked(readRestoreRecoveryInventory).mockResolvedValue([
      {
        status: 'damaged',
        key: rawValue.key,
        scope: rawValue.scope,
        createdAt: null,
        rawValue,
        recordHash: 'sha256:exact-record',
        exportable: true,
        reason: 'created_at_invalid',
        safetyIssue: null,
      },
    ])

    render(<RestoreRecoveryCopies accountId="account-synthetic" />)
    const trigger = await screen.findByRole('button', { name: '恢复前备份（1）' })
    expect(readRestoreRecoveryInventory).not.toHaveBeenCalled()
    expect(quickReads).not.toHaveBeenCalled()
    await user.click(trigger)
    expect(await screen.findByText(/1 份记录已损坏/)).toBeInTheDocument()
    expect(screen.getByText(/创建时间无效；可下载原始内容留档/)).toBeInTheDocument()
    const row = screen.getByText(/损坏记录 · 损坏的合成恢复副本/).closest('.restore-recovery__row')
    if (!(row instanceof HTMLElement)) throw new Error('Expected the damaged recovery row.')

    const download = screen.getByRole('button', { name: '下载原始记录' })
    const remove = screen.getByRole('button', { name: '移除损坏记录' })
    expect(remove).toBeDisabled()
    await user.click(download)

    expect(downloadJson).toHaveBeenCalledExactlyOnceWith(
      rawValue,
      'soda-terminal-damaged-restore-recovery-unknown-damaged.json',
    )
    await waitFor(() => expect(remove).toBeEnabled())
    await user.click(remove)
    expect(removeDamagedRestoreRecovery).not.toHaveBeenCalled()
    await user.click(await screen.findByRole('button', { name: '确认移除损坏记录' }))
    expect(removeDamagedRestoreRecovery).toHaveBeenCalledExactlyOnceWith(
      rawValue.key,
      'sha256:exact-record',
      'downloaded_and_keep_external_copy',
    )
  })

  it('explains the full quota and the safe next action', async () => {
    vi.mocked(countRestoreRecoveries).mockResolvedValue(10)
    const user = userEvent.setup()
    vi.mocked(readRestoreRecoveryInventory).mockResolvedValue(
      Array.from({ length: 10 }, (_, index) => ({
        status: 'damaged' as const,
        key: `backup-restore-recovery-v1-${index}`,
        scope: `损坏副本 ${index}`,
        createdAt: null,
        rawValue: { synthetic: index },
        recordHash: `sha256:${index}`,
        exportable: true,
        reason: 'record_invalid' as const,
        safetyIssue: null,
      })),
    )

    render(<RestoreRecoveryCopies accountId="account-synthetic" />)
    await user.click(await screen.findByRole('button', { name: '恢复前备份（10）' }))
    expect(await screen.findByText(/其中 10 份记录已损坏/)).toBeInTheDocument()
    expect(screen.getByText(/恢复前副本已达 10 份上限/)).toBeInTheDocument()
    expect(screen.getByText(/系统不会自动清理/)).toBeInTheDocument()
  })

  it('keeps NaN and cyclic records visible without marking them downloaded or removable', async () => {
    vi.mocked(countRestoreRecoveries).mockResolvedValue(2)
    const user = userEvent.setup()
    vi.mocked(readRestoreRecoveryInventory).mockResolvedValue([
      {
        status: 'damaged',
        key: 'backup-restore-recovery-v1-nan',
        scope: 'NaN 合成副本',
        createdAt: null,
        rawValue: { synthetic: Number.NaN },
        recordHash: null,
        exportable: false,
        reason: 'record_not_json_safe',
        safetyIssue: 'non_finite_number',
      },
      {
        status: 'damaged',
        key: 'backup-restore-recovery-v1-cycle',
        scope: '循环合成副本',
        createdAt: null,
        rawValue: { synthetic: 'cycle' },
        recordHash: null,
        exportable: false,
        reason: 'record_not_json_safe',
        safetyIssue: 'cycle',
      },
    ])

    render(<RestoreRecoveryCopies accountId="account-synthetic" />)
    await user.click(await screen.findByRole('button', { name: '恢复前备份（2）' }))
    const downloads = await screen.findAllByRole('button', { name: '无法安全导出' })
    const removals = screen.getAllByRole('button', { name: '无法安全移除' })
    expect(downloads).toHaveLength(2)
    expect(removals).toHaveLength(2)
    for (const button of [...downloads, ...removals]) expect(button).toBeDisabled()
    expect(screen.getByText(/检测到 无效数值/)).toBeInTheDocument()
    expect(screen.getByText(/检测到 循环引用/)).toBeInTheDocument()
    expect(downloadJson).not.toHaveBeenCalled()
    expect(removeDamagedRestoreRecovery).not.toHaveBeenCalled()
  })
  it('downloads an independent before-asset file without enabling removal of the original receipt', async () => {
    const user = userEvent.setup()
    const sourceId = 'account-synthetic'
    const copyId = 'account-before-import'
    const recoveryKey = 'asset-quick-read-recovery-' + 'a'.repeat(64)
    const value = { historical: 'receipt' }
    const downloaded = { account: { id: copyId } } as AccountBackup
    vi.mocked(readRestoreRecoveryInventory).mockResolvedValue([])
    quickKeys.mockResolvedValue([
      sourceId + ':' + recoveryKey,
      sourceId + ':asset-quick-read-recovery-invalid',
    ])
    quickReads.mockResolvedValue([
      { key: recoveryKey, updatedAt: '2026-10-10T00:00:00.000Z', value },
    ])
    vi.mocked(createQuickReadBeforeBackup).mockResolvedValue(downloaded)
    vi.mocked(getAccountBackupFilename).mockReturnValue('before-import.json')
    render(<RestoreRecoveryCopies accountId={sourceId} />)
    await user.click(await screen.findByRole('button', { name: '恢复前备份（1）' }))
    await user.click(await screen.findByRole('button', { name: '导出导入前资产' }))
    expect(createQuickReadBeforeBackup).toHaveBeenCalledExactlyOnceWith(
      sourceId,
      recoveryKey,
      contentHash(value),
      undefined,
      undefined,
      'zh-CN',
    )
    expect(getAccountBackupFilename).toHaveBeenCalledWith(copyId)
    expect(downloadJson).toHaveBeenCalledExactlyOnceWith(downloaded, 'before-import.json')
    expect(screen.getByRole('button', { name: '移除本机副本' })).toBeDisabled()
  })
  it('does not retain a pending recovery dialog or load backup contents after switching accounts', async () => {
    const user = userEvent.setup()
    const key = 'asset-quick-read-recovery-' + 'a'.repeat(64)
    quickKeys.mockResolvedValue(['account-alpha:' + key])
    quickReads.mockResolvedValue([{ key, updatedAt: '2026-10-10T00:00:00.000Z', value: {} }])
    const view = render(
      <RestoreRecoveryCopies accountId="account-alpha" onSpaceAvailable={vi.fn()} />,
    )
    const trigger = await screen.findByRole('button', { name: '管理快读副本' })
    expect(quickReads).not.toHaveBeenCalled()
    await user.click(trigger)
    await screen.findByRole('button', { name: '导出导入前资产' })
    quickKeys.mockResolvedValue(['account-beta:' + key])
    quickReads.mockClear()
    view.rerender(<RestoreRecoveryCopies accountId="account-beta" onSpaceAvailable={vi.fn()} />)
    await screen.findByRole('button', { name: '管理快读副本' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(quickReads).not.toHaveBeenCalled()
    expect(readRestoreRecoveryInventory).not.toHaveBeenCalled()
  })

  it('frees one Quick Read slot from the blocked preview only after the oldest copy is saved', async () => {
    const user = userEvent.setup()
    const released = vi.fn()
    const rows = Array.from({ length: 10 }, (_, i) => ({
      key: 'asset-quick-read-recovery-' + String(i).repeat(64),
      updatedAt: new Date(Date.UTC(2026, 10, 10 - i)).toISOString(),
      value: { index: i },
    }))
    const backup = {
      account: { id: 'synthetic' },
      data: { preferences: rows },
    } as unknown as AccountBackup
    vi.mocked(createAccountBackup).mockResolvedValue(backup)
    vi.mocked(getAccountBackupFilename).mockReturnValue('account.json')
    quickReads.mockResolvedValue(rows)
    quickKeys.mockResolvedValue(rows.map((row) => 'synthetic:' + row.key))
    render(<RestoreRecoveryCopies accountId="synthetic" onSpaceAvailable={released} />)
    await user.click(await screen.findByRole('button', { name: '管理快读副本' }))
    const first = (await screen.findAllByRole('button', { name: '移除本机副本' }))[0]!
    expect(first).toBeDisabled()
    await user.click(screen.getAllByRole('button', { name: '下载备份' })[0]!)
    expect(downloadJson).toHaveBeenCalledWith(backup, 'account.json')
    await user.click(first)
    expect(released).not.toHaveBeenCalled()
    await user.click(await screen.findByRole('button', { name: '确认移除本机副本' }))
    expect(removeSavedAssetQuickReadRecovery).toHaveBeenCalledWith(
      'synthetic',
      rows[9]!.key,
      contentHash(rows[9]!.value),
      'downloaded_and_keep_external_copy',
    )
    expect(released).toHaveBeenCalledTimes(1)
  })
})
