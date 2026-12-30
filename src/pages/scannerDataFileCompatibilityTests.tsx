import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode, type ComponentType } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createAccountBackup } from '../accounts/backup'
import { localDataFileMaxBytes } from '../application/localDataFile'
import { createAccount, setActiveAccount } from '../accounts/repository'
import { scopeLegacyEntity } from '../accounts/types'
import { database } from '../db/database'
import { sampleDiscs } from '../evaluation/fixtures'
import {
  createReadyScannerStaging,
  type createScannerRuntimeCommands,
} from './scannerAssistantPageTestSupport'

function jsonFile(value: unknown, name = 'local-data.json') {
  const text = JSON.stringify(value)
  const file = new File([text], name, { type: 'application/json' })
  Object.defineProperty(file, 'text', { value: vi.fn(async () => text), configurable: true })
  return file
}

async function backupFixture() {
  const account = await createAccount('文件兼容账户', database, {
    id: 'account-file-compatibility',
  })
  await setActiveAccount(account.id, database)
  await database.accountDriveDiscs.add(
    scopeLegacyEntity(
      account.id,
      { ...sampleDiscs.treasureCandidate, id: 'file-compat-disc' },
      '2026-10-09T00:00:00.000Z',
    ),
  )
  return createAccountBackup(account.id, database)
}

// 正式账户资产零写：仅扫描文件检查允许独立暂存，账户、资产、标签、鉴定、规划仍完整守恒。
async function accountSnapshot(includeStaging = true) {
  return Promise.all(
    database.tables
      .filter(
        (table) =>
          table.name.startsWith('account') &&
          (includeStaging ||
            !['accountScanImportBatches', 'accountScanImportItems'].includes(table.name)),
      )
      .map((table) => table.toArray()),
  )
}

async function expectUnimportedCheckDraft() {
  const batches = await database.accountScanImportBatches.toArray()
  const items = await database.accountScanImportItems.toArray()
  expect(batches).toHaveLength(1)
  expect(items).toHaveLength(1)
  expect(batches[0].accountId).toBe('account-file-compatibility')
  expect(batches[0].importHistory?.some((entry) => entry.action === 'imported')).not.toBe(true)
  expect(items[0].state).not.toBe('imported')
}

export function registerScannerDataFileCompatibilityTests({
  App,
  setRuntimeState,
  runtimeMock,
}: {
  App: ComponentType
  runtimeMock: { commands: ReturnType<typeof createScannerRuntimeCommands> }
  setRuntimeState: (state: string) => void
}) {
  describe('account backup and scan file entry compatibility', () => {
    beforeEach(() => {
      Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
        value: vi.fn(),
        configurable: true,
      })
    })

    it('hands a scanner backup to the existing account dialog once without writing, including Strict Mode', async () => {
      const file = jsonFile(await backupFixture(), 'backup-with-neutral-name.json')
      const before = await accountSnapshot()
      render(
        <StrictMode>
          <App />
        </StrictMode>,
      )
      const fileInput = await screen.findByLabelText('选择本机文件（JSON）', {}, { timeout: 5000 })
      const deferFrame = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(-1)
      let dialog: HTMLElement
      try {
        // Exercise a file selection after mount, including Strict Mode's effect replay.
        expect(fileInput).toBeEnabled()
        await userEvent.upload(fileInput, file)
        dialog = await screen.findByRole(
          'dialog',
          { name: '用所选备份恢复账户？' },
          { timeout: 15000 },
        )
      } finally {
        deferFrame.mockRestore()
      }
      expect(window.location.pathname).toBe('/assets/account')
      expect(window.location.hash).toBe('#restore-backup')
      expect(within(dialog).getByText(file.name)).toBeVisible()
      expect(within(dialog).getByText(/1 张驱动盘/)).toBeVisible()
      expect(screen.queryByRole('region', { name: '单账户备份检查' })).not.toBeInTheDocument()
      expect(screen.getAllByRole('dialog')).toHaveLength(1)
      expect(await accountSnapshot()).toEqual(before)
      const cancel = within(dialog).getByRole('button', { name: '取消' })
      expect(cancel).toHaveFocus()
      fireEvent.click(cancel)
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
      await waitFor(() =>
        expect(screen.queryByRole('region', { name: '单账户备份检查' })).not.toBeInTheDocument(),
      )
      const reads = vi.mocked(file.text).mock.calls.length
      const picker = screen.getByRole('button', { name: '选择或拖入 JSON' })
      await waitFor(() => expect(picker).toHaveFocus())
      await act(async () => {
        const returned = new Promise((resolve) =>
          window.addEventListener('popstate', resolve, { once: true }),
        )
        window.history.back()
        await returned
      })
      await screen.findByLabelText('选择本机文件（JSON）')
      expect(screen.queryByRole('region', { name: '单账户备份检查' })).not.toBeInTheDocument()
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(vi.mocked(file.text).mock.calls.length).toBe(reads)
      expect(await accountSnapshot()).toEqual(before)
    }, 30_000)

    it('routes the original oversized File to account preflight once and cancels without writing', async () => {
      const backup = await backupFixture()
      const before = await accountSnapshot()
      const file = jsonFile(backup, 'oversized.json')
      Object.defineProperty(file, 'size', { value: localDataFileMaxBytes + 1 })
      render(<App />)
      const picker = await screen.findByLabelText('选择本机文件（JSON）')
      const requests: unknown[] = []
      const terminate = vi.fn()
      vi.stubGlobal(
        'Worker',
        class {
          onmessage?: (event: { data: unknown }) => void
          terminate = terminate
          postMessage(input: unknown) {
            requests.push(input)
            const value = input === file ? backup : 'account-backup'
            queueMicrotask(() => this.onmessage?.({ data: { value } }))
          }
        },
      )
      try {
        fireEvent.change(picker, { target: { files: [file] } })
        const dialog = await screen.findByRole(
          'dialog',
          { name: '用所选备份恢复账户？' },
          { timeout: 15000 },
        )
        expect(window.location.pathname).toBe('/assets/account')
        expect(requests).toHaveLength(2)
        expect((requests[0] as { routeAccountOnly: File }).routeAccountOnly).toBe(file)
        expect(requests[1]).toBe(file)
        expect(terminate).toHaveBeenCalledTimes(2)
        expect(file.text).not.toHaveBeenCalled()
        expect(within(dialog).getByText(file.name)).toBeVisible()
        fireEvent.click(within(dialog).getByRole('button', { name: '取消' }))
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
        expect(await accountSnapshot()).toEqual(before)
        expect(runtimeMock.commands.startScan).not.toHaveBeenCalled()
      } finally {
        vi.unstubAllGlobals()
      }
    }, 20000)

    it.each(['unchecked', 'completed'])(
      'carries a scan result to confirmation in state %s with no formal account asset writes or reselecting',
      async (state) => {
        await backupFixture()
        setRuntimeState(state)
        const before = await accountSnapshot(false)
        window.history.replaceState({}, '', '/assets/account')
        const { container } = render(<App />)
        await screen.findByRole('button', { name: '选择或拖入 JSON' }, { timeout: 15000 })
        const file = jsonFile(
          createReadyScannerStaging(),
          'soda-terminal-account-misleading-name.json',
        )
        fireEvent.change(container.querySelector('input[type="file"]')!, {
          target: { files: [file] },
        })
        expect(
          await screen.findByRole('button', { name: '导入' }, { timeout: 10000 }),
        ).toBeEnabled()
        expect(window.location.pathname).toBe('/system/scanner')
        expect(screen.getByLabelText('选择本机文件（JSON）')).toBeDisabled()
        expect(screen.queryByRole('button', { name: '继续检查并导入' })).not.toBeInTheDocument()
        expect(await accountSnapshot(false)).toEqual(before)
        await expectUnimportedCheckDraft()
        expect(runtimeMock.commands.startScan).not.toHaveBeenCalled()
      },
    )

    it('still rejects an invalid backup through the actual restore validator', async () => {
      const backup = await backupFixture()
      const before = await accountSnapshot()
      render(<App />)
      fireEvent.change(await screen.findByLabelText('选择本机文件（JSON）'), {
        target: { files: [jsonFile({ ...backup, formatVersion: 99 })] },
      })
      await screen.findByRole('alert')
      expect(window.location.pathname).toBe('/assets/account')
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(await accountSnapshot()).toEqual(before)
    })

    it('keeps a transferred scan file pending until an active scan releases the input', async () => {
      await backupFixture()
      const before = await accountSnapshot(false)
      setRuntimeState('scanning')
      window.history.replaceState({}, '', '/assets/account')
      const { container } = render(<App />)
      await screen.findByRole('button', { name: '选择或拖入 JSON' }, { timeout: 15000 })
      fireEvent.change(container.querySelector('input[type="file"]')!, {
        target: { files: [jsonFile(createReadyScannerStaging())] },
      })
      await screen.findByRole('button', { name: '停止本次扫描' })
      expect(screen.queryByRole('button', { name: '导入' })).not.toBeInTheDocument()
      expect(await database.accountScanImportBatches.count()).toBe(0)
      expect(await accountSnapshot(false)).toEqual(before)
      // Use the runtime subscription. A second browser navigation could mask a lost transfer.
      await act(async () => setRuntimeState('ready'))
      await waitFor(() =>
        expect(document.querySelector('.scanner-golden')).toHaveAttribute(
          'data-scanner-visual-state',
          'ready',
        ),
      )
      expect(await screen.findByRole('button', { name: '导入' }, { timeout: 10000 })).toBeEnabled()
      await expectUnimportedCheckDraft()
      expect(runtimeMock.commands.startScan).not.toHaveBeenCalled()
      expect(await accountSnapshot(false)).toEqual(before)
    }, 30000)

    it('holds the transferred file while connecting and opens its preview on readiness', async () => {
      await backupFixture()
      const before = await accountSnapshot(false)
      setRuntimeState('connecting')
      window.history.replaceState({}, '', '/assets/account')
      const { container } = render(<App />)
      await screen.findByRole('button', { name: '选择或拖入 JSON' }, { timeout: 15000 })
      const file = jsonFile(createReadyScannerStaging())
      fireEvent.change(container.querySelector('input[type="file"]')!, {
        target: { files: [file] },
      })
      await screen.findByLabelText('选择本机文件（JSON）')
      expect(file.text).toHaveBeenCalledTimes(1)
      expect(screen.queryByRole('button', { name: '导入' })).not.toBeInTheDocument()
      await act(async () => setRuntimeState('ready'))
      expect(await screen.findByRole('button', { name: '导入' }, { timeout: 10000 })).toBeEnabled()
      await expectUnimportedCheckDraft()
      expect(await accountSnapshot(false)).toEqual(before)
    }, 30000)

    it('does not navigate for an older scanner file read that finishes after a replacement selection', async () => {
      const backup = await backupFixture()
      const before = await accountSnapshot(false)
      let finishRead!: (value: string) => void
      const oldFile = jsonFile(backup)
      Object.defineProperty(oldFile, 'text', {
        value: () =>
          new Promise<string>((resolve) => {
            finishRead = resolve
          }),
      })
      render(<App />)
      const picker = await screen.findByLabelText('选择本机文件（JSON）')
      fireEvent.change(picker, { target: { files: [oldFile] } })
      fireEvent.change(picker, { target: { files: [jsonFile(createReadyScannerStaging())] } })
      await screen.findByRole('button', { name: '导入' }, { timeout: 10000 })
      const stagedBeforeLateRead = await Promise.all([
        database.accountScanImportBatches.toArray(),
        database.accountScanImportItems.toArray(),
      ])
      await act(async () => finishRead(JSON.stringify(backup)))
      expect(
        await Promise.all([
          database.accountScanImportBatches.toArray(),
          database.accountScanImportItems.toArray(),
        ]),
      ).toEqual(stagedBeforeLateRead)
      expect(window.location.pathname).toBe('/system/scanner')
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(screen.queryByRole('region', { name: '单账户备份检查' })).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: '导入' })).toBeEnabled()
      expect(await accountSnapshot(false)).toEqual(before)
      await expectUnimportedCheckDraft()
      expect(runtimeMock.commands.startScan).not.toHaveBeenCalled()
    }, 20000)

    it('does not navigate for an older account file read that finishes after a replacement backup', async () => {
      const backup = await backupFixture()
      let finishRead!: (value: string) => void
      const oldFile = jsonFile(createReadyScannerStaging())
      Object.defineProperty(oldFile, 'text', {
        value: () =>
          new Promise<string>((resolve) => {
            finishRead = resolve
          }),
      })
      window.history.replaceState({}, '', '/assets/account')
      const { container } = render(<App />)
      await screen.findByRole('button', { name: '选择或拖入 JSON' })
      const picker = container.querySelector('input[type="file"]')!
      fireEvent.change(picker, { target: { files: [oldFile] } })
      fireEvent.change(picker, { target: { files: [jsonFile(backup, 'latest-backup.json')] } })
      const dialog = await screen.findByRole('dialog', { name: '用所选备份恢复账户？' })
      await act(async () => finishRead(JSON.stringify(createReadyScannerStaging())))
      expect(window.location.pathname).toBe('/assets/account')
      expect(within(dialog).getByText('latest-backup.json')).toBeVisible()
    })
  })
}
