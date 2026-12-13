import type { ComponentProps } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ScannerHandoffSection } from './ScannerHandoffSection'
import type { ScannerAssistantSnapshot } from '../scanner/runtime'
import { createScannerTargetAccountBinding } from '../scanner/targetAccountBinding'
import { createScannerRuntimeSnapshot } from './scannerAssistantTestFixture'
import { ScannerCompletedSummary } from './ScannerCompletedSummary'
import { ScannerAccountGate } from './ScannerAccountHydrationGate'
import { getPublicFormalImportActiveAccount } from '../application/publicFormalImportAccount'
import { useState } from 'react'
import { resetAppLocaleForTest, setAppLocale } from '../i18n'

vi.mock('../application/publicFormalImportAccount', () => ({
  getPublicFormalImportActiveAccount: vi.fn(),
}))

vi.mock('./FormalDiscImportPage', () => ({
  FormalDiscImportPage: ({
    secondaryAction,
    diagnosticFeedback,
  }: {
    secondaryAction: React.ReactNode
    diagnosticFeedback: React.ReactNode
  }) => (
    <div>
      一次导入区域{secondaryAction}
      {diagnosticFeedback}
    </div>
  ),
}))

function props(): ComponentProps<typeof ScannerHandoffSection> {
  const snapshot = createScannerRuntimeSnapshot('completed') as ScannerAssistantSnapshot
  snapshot.summary = {
    ...snapshot.summary!,
    needsReview: 0,
    unreadable: 0,
    reliable: 384,
    resultStatus: 'ready_for_review',
  }
  return {
    inlineImportOpen: false,
    snapshot,
    accountState: { activeAccount: undefined, accounts: [], discCounts: new Map() },
    selectedAccount: undefined,
    effectiveSelectedAccountId: 'account-test',
    frozenTargetValidation: {
      valid: true,
      binding: createScannerTargetAccountBinding({
        account: { id: 'account-test', displayName: '测试目标' },
        baselineDiscCount: 12,
      }),
    },
    resultEligibleForFormalReview: true,
    completedBindingIssue: null,
    scanIdentityEvidence: { source: 'synthetic', value: '测试目标' },
    currentReceivingAccountName: '测试目标',
    resultSummary: <div>冗长明细不应出现</div>,
    handoffState: { status: 'idle' },
    discardDraftConfirmationOpen: false,
    onSelectAccountId: vi.fn(),
    onReturnToTargetSelection: vi.fn(),
    onImportSuccess: vi.fn(),
    onHandOffResult: vi.fn(),
    onBindCompletedResult: vi.fn(),
    onSetDiscardDraftConfirmationOpen: vi.fn(),
    onDiscardIncompleteDraftAndRetry: vi.fn(),
    onRepairCompletedBatchAndRetry: vi.fn(),
    sharedTargetSelection: true,
  }
}

describe('OCR card result handoff', () => {
  it.each([false, true])(
    'blocks missing-summary import and account binding even with inlineImportOpen=%s',
    (inlineImportOpen) => {
      const input = props()
      input.snapshot = { ...input.snapshot, summary: undefined }
      input.inlineImportOpen = inlineImportOpen
      input.onExportResult = vi.fn()
      render(<ScannerHandoffSection {...input} />)
      expect(screen.getByRole('alert')).toHaveTextContent('结果摘要缺失')
      expect(screen.queryByText('一次导入区域')).not.toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: /确认账户|导入|重新检查/ }),
      ).not.toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: '导出' }))
      expect(input.onExportResult).toHaveBeenCalledOnce()
      expect(input.onBindCompletedResult).not.toHaveBeenCalled()
      expect(input.onHandOffResult).not.toHaveBeenCalled()
      fireEvent.click(screen.getByRole('button', { name: '放弃' }))
      expect(input.onReturnToTargetSelection).toHaveBeenCalledOnce()
    },
  )

  it('distinguishes a missing completed summary from confirmed zero counts', () => {
    const snapshot = props().snapshot
    const view = render(
      <ScannerCompletedSummary
        snapshot={{ ...snapshot, summary: undefined }}
        completedImportCount={null}
      />,
    )
    expect(screen.queryByText('0 张')).not.toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('当前不能导入')
    view.rerender(
      <ScannerCompletedSummary
        snapshot={{
          ...snapshot,
          summary: { ...snapshot.summary!, uniqueRecords: 0, reliable: 0, needsReview: 0 },
        }}
        completedImportCount={null}
      />,
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText('可直接导入 0 张')).toBeInTheDocument()
  })

  it('keeps first account read, error and recovery in the selected language', async () => {
    setAppLocale('en')
    try {
      vi.mocked(getPublicFormalImportActiveAccount)
        .mockRejectedValueOnce(new Error('private-path'))
        .mockResolvedValue(undefined)
      render(<ScannerAccountGate>{() => <button>Start scan</button>}</ScannerAccountGate>)
      expect(screen.getByRole('status')).toHaveTextContent('Reading local accounts')
      expect(screen.getByRole('status')).toHaveClass('sr-only')
      expect(screen.queryByRole('heading', { name: 'Scan & Import' })).toBeNull()
      expect(screen.queryByRole('button', { name: 'Start scan' })).toBeNull()
      expect(document.querySelector('[data-route-content-loading]')).toBeInTheDocument()
      expect(document.body.textContent).not.toMatch(/[\u4e00-\u9fff]/u)
      const retry = await screen.findByRole('button', { name: 'Retry' })
      expect(screen.getByRole('alert')).toHaveTextContent('Could not read local accounts')
      expect(document.body.textContent).not.toMatch(/private-path|[\u4e00-\u9fff]/u)
      expect(document.querySelector('[data-route-content-loading]')).toBeNull()
      fireEvent.click(retry)
      expect(await screen.findByRole('button', { name: 'Start scan' })).toBeEnabled()
    } finally {
      resetAppLocaleForTest()
    }
  })

  it('retries failed account hydration without showing empty-account task controls', async () => {
    vi.mocked(getPublicFormalImportActiveAccount)
      .mockRejectedValueOnce(new Error('private-path'))
      .mockResolvedValue(undefined)
    const child = vi.fn(() => <button>开始测试任务</button>)
    render(<ScannerAccountGate>{child}</ScannerAccountGate>)
    expect(screen.getByRole('status')).toHaveTextContent('正在读取本地账户')
    await screen.findByRole('button', { name: '重试读取' })
    expect(child).not.toHaveBeenCalled()
    expect(document.body.textContent).not.toContain('private-path')
    fireEvent.click(screen.getByRole('button', { name: '重试读取' }))
    expect(await screen.findByRole('button', { name: '开始测试任务' })).toBeEnabled()
  })

  it('preserves the mounted task on refresh failure and blocks edits until retry succeeds', async () => {
    let rejectRefresh!: (reason: Error) => void
    const held = new Promise<never>((_, reject) => {
      rejectRefresh = reject
    })
    vi.mocked(getPublicFormalImportActiveAccount)
      .mockReset()
      .mockResolvedValueOnce(undefined)
      .mockReturnValueOnce(held)
      .mockResolvedValue(undefined)
    function Task({ refresh }: { refresh: () => void }) {
      const [count, setCount] = useState(0)
      return (
        <>
          <button onClick={() => setCount(count + 1)}>保留任务 {count}</button>
          <button onClick={refresh}>刷新账户</button>
        </>
      )
    }
    render(<ScannerAccountGate>{(_, refresh) => <Task refresh={refresh} />}</ScannerAccountGate>)
    fireEvent.click(await screen.findByRole('button', { name: '保留任务 0' }))
    fireEvent.click(screen.getByRole('button', { name: '刷新账户' }))
    await waitFor(() => expect(screen.getByRole('button', { name: '保留任务 1' })).toBeDisabled())
    await act(async () => rejectRefresh(new Error('read failed')))
    fireEvent.click(await screen.findByRole('button', { name: '重试读取' }))
    await waitFor(() => expect(screen.getByRole('button', { name: '保留任务 1' })).toBeEnabled())
  })
  it('shows account and count while automatic checking runs, without another result-opening step', () => {
    const input = props()
    render(<ScannerHandoffSection {...input} />)
    expect(screen.getByText('测试目标')).toBeInTheDocument()
    expect(screen.getByText('384 张 S 级驱动盘')).toBeInTheDocument()
    expect(screen.queryByText('冗长明细不应出现')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /查看扫描结果|导入/ })).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('尚未导入')
    fireEvent.click(screen.getByRole('button', { name: '放弃' }))
    expect(input.onReturnToTargetSelection).toHaveBeenCalledOnce()
    expect(input.onHandOffResult).not.toHaveBeenCalled()
  })

  it('offers an explicit checking retry on failure', () => {
    const input = props()
    input.handoffState = { status: 'error', message: '读取失败，请重试' }
    render(<ScannerHandoffSection {...input} />)
    fireEvent.click(screen.getByRole('button', { name: '重新检查' }))
    expect(input.onHandOffResult).toHaveBeenCalledOnce()
    expect(screen.getByRole('alert')).toHaveTextContent('读取失败')
    expect(screen.getByRole('alert').tagName).toBe('P')
    expect(document.querySelector('.scanner-handoff__recovery-actions')).toBeNull()
  })

  it('leaves an inline import failure in its form without a second error block', () => {
    const input = props()
    input.handoffState = { status: 'error', message: '更新失败，请重试' }
    input.diagnosticFeedback = <span>发送本次诊断</span>
    render(<ScannerHandoffSection {...input} inlineImportOpen />)
    expect(screen.getByText('一次导入区域')).toBeVisible()
    expect(screen.queryByText('更新失败，请重试')).not.toBeInTheDocument()
    expect(document.querySelector('details')).toBeNull()
    expect(document.querySelector('.scanner-handoff__recovery-actions')).toBeNull()
    expect(screen.getByText('发送本次诊断')).toBeVisible()
  })

  it('retains calibration details and the guarded review action for abnormal results', () => {
    const input = props()
    input.snapshot.summary!.needsReview = 2
    render(<ScannerHandoffSection {...input} />)
    expect(screen.getByText('冗长明细不应出现')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '检查需确认的记录' }))
    expect(input.onHandOffResult).toHaveBeenCalledOnce()
  })

  it('keeps the standalone result-opening contract', () => {
    render(<ScannerHandoffSection {...props()} sharedTargetSelection={false} />)
    expect(screen.getByRole('button', { name: '查看扫描结果' })).toBeInTheDocument()
    expect(screen.getByText('冗长明细不应出现')).toBeInTheDocument()
  })

  it('places export and discard beside the compact import action and blocks export while checking', () => {
    const input = props()
    const onExportResult = vi.fn()
    const view = render(
      <ScannerHandoffSection {...input} inlineImportOpen onExportResult={onExportResult} />,
    )
    fireEvent.click(screen.getByRole('button', { name: '导出' }))
    expect(onExportResult).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: '放弃' }))
    expect(input.onReturnToTargetSelection).toHaveBeenCalledOnce()
    view.rerender(
      <ScannerHandoffSection
        {...input}
        inlineImportOpen
        onExportResult={onExportResult}
        handoffState={{ status: 'working', message: '正在检查' }}
      />,
    )
    expect(screen.getByRole('button', { name: '导出' })).toBeDisabled()
  })

  it('renders diagnostic feedback inline within scanner-result-ready__actions alongside discard button', () => {
    const input = props()
    input.diagnosticFeedback = (
      <button type="button" data-testid="handoff-diagnostic-trigger">
        画面扫描诊断
      </button>
    )
    render(<ScannerHandoffSection {...input} />)
    const discardButton = screen.getByRole('button', { name: '放弃' })
    const actionsRow = discardButton.closest<HTMLElement>('.scanner-result-ready__actions')!
    expect(actionsRow).toBeInTheDocument()
    const diagnosticTrigger = screen.getByTestId('handoff-diagnostic-trigger')
    expect(actionsRow).toContainElement(diagnosticTrigger)
    expect(actionsRow).toContainElement(discardButton)
  })

  it('renders diagnostic feedback inline within scanner-target-review__actions when binding issue occurs', () => {
    const input = props()
    input.frozenTargetValidation = {
      valid: false,
      code: 'target_account_changed',
      message: '扫描账户与目标账户不一致',
    }
    input.resultEligibleForFormalReview = false
    input.selectedAccount = {
      id: 'account-test',
      displayName: '测试目标',
      createdAt: '2026-10-17T00:00:00Z',
      updatedAt: '2026-10-17T00:00:00Z',
      isDefault: true,
      status: 'active',
      source: 'manual',
    }
    input.completedBindingIssue = {
      title: '账户不匹配',
      message: '扫描账户与目标账户不一致',
    }
    input.diagnosticFeedback = (
      <button type="button" data-testid="target-review-diagnostic-trigger">
        画面扫描诊断
      </button>
    )
    render(<ScannerHandoffSection {...input} />)
    const confirmButton = screen.getByRole('button', { name: '用此账户检查结果' })
    const actionsRow = confirmButton.closest<HTMLElement>('.scanner-target-review__actions')!
    expect(actionsRow).toBeInTheDocument()
    const diagnosticTrigger = screen.getByTestId('target-review-diagnostic-trigger')
    expect(actionsRow).toContainElement(diagnosticTrigger)
    expect(actionsRow).toContainElement(confirmButton)
  })
})
