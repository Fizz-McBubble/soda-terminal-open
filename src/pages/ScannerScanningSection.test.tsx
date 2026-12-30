import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { resetAppLocaleForTest, setAppLocale } from '../i18n'
import { ScannerScanningSection } from './ScannerScanningSection'
import type { ScannerAssistantSnapshot } from '../scanner/runtime'
import { createScannerTargetAccountBinding } from '../scanner/targetAccountBinding'
import { createScannerRuntimeSnapshot } from './scannerAssistantTestFixture'

const snapshot = () => createScannerRuntimeSnapshot('scanning') as ScannerAssistantSnapshot
const binding = () =>
  createScannerTargetAccountBinding({
    account: { id: 'account-test', displayName: '测试目标' },
    baselineDiscCount: 12,
  })

describe('OCR in-card scanning progress', () => {
  afterEach(() => resetAppLocaleForTest())

  it.each([
    ['zh-CN', 'local', 'windowed', '本地版 · 窗口模式 · 画面 1920 × 1080'],
    ['zh-CN', 'cloud', 'maximized', '云绝 · 最大化窗口 · 画面 1920 × 1080'],
    [
      'en',
      'local',
      'borderless_fullscreen',
      'Local PC · Borderless (fills screen) · Game view 1920 × 1080',
    ],
    ['en', 'cloud', 'borderless_windowed', 'Cloud ZZZ · Borderless window · Game view 1920 × 1080'],
    ['en', 'local', 'unknown', 'Local PC · Display mode unconfirmed · Game view 1920 × 1080'],
  ] as const)(
    'shows only the measured game view during a scan (%s, %s, %s)',
    (locale, clientKind, windowMode, label) => {
      setAppLocale(locale, { persist: false })
      const current = snapshot()
      current.diagnostics = {
        reportId: crypto.randomUUID(),
        outcome: 'unknown',
        stage: 'capture',
        code: 'none',
        evidence: { clientKind, windowMode, windowTitle: 'private title' },
        environment: { width: 1920, height: 1080 },
        counts: {},
        versions: {},
        durationMs: null,
      }
      const props = {
        targetBinding: binding(),
        frozenTargetIssue: null,
        onReturnToTargetSelection: vi.fn(),
        onSafeStop: vi.fn(),
      }
      const { rerender, container } = render(
        <ScannerScanningSection {...props} snapshot={current} />,
      )
      const meta = container.querySelector('.scanner-web__progress-meta')
      expect(meta).toContainElement(screen.getByText(label))
      expect(meta).not.toHaveTextContent(/private title|独占|exclusive|unknown|borderless_/i)
      rerender(
        <ScannerScanningSection
          {...props}
          snapshot={{
            ...current,
            diagnostics: { ...current.diagnostics, evidence: { clientKind } },
          }}
        />,
      )
      expect(meta).not.toHaveTextContent(/1920|本地版|云绝|Local PC|Cloud ZZZ/)
      rerender(
        <ScannerScanningSection
          {...props}
          snapshot={{
            ...current,
            diagnostics: { ...current.diagnostics, environment: { width: 1920, height: -1 } },
          }}
        />,
      )
      expect(meta).not.toHaveTextContent(/1920|1080|-1/)
    },
  )

  it('shows the target and live progress with a working safe-stop action', () => {
    const stop = vi.fn()
    render(
      <ScannerScanningSection
        targetBinding={binding()}
        frozenTargetIssue={null}
        snapshot={snapshot()}
        onReturnToTargetSelection={vi.fn()}
        onSafeStop={stop}
      />,
    )
    expect(screen.getByText('目标账户：测试目标')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('value', '128')
    expect(screen.getByRole('progressbar')).toHaveAttribute('max', '384')
    expect(screen.getByRole('alert')).toHaveTextContent('扫描期间请不要操作、切换或最小化游戏')
    expect(screen.getByRole('alert')).not.toHaveTextContent('Esc')
    fireEvent.click(screen.getByRole('button', { name: '停止本次扫描' }))
    expect(stop).toHaveBeenCalledOnce()
  })

  it('offers Esc only during a live scan with native support and keeps the web stop button', () => {
    const props = {
      targetBinding: binding(),
      frozenTargetIssue: null,
      onReturnToTargetSelection: vi.fn(),
      onSafeStop: vi.fn(),
    }
    const current = { ...snapshot(), capabilities: ['scan_escape'] }
    const { rerender } = render(<ScannerScanningSection {...props} snapshot={current} />)
    expect(screen.getByRole('alert')).toHaveTextContent('在游戏中按 Esc')
    expect(screen.getByRole('button', { name: '停止本次扫描' })).toBeEnabled()
    rerender(<ScannerScanningSection {...props} snapshot={{ ...current, state: 'paused' }} />)
    expect(screen.getByRole('alert')).not.toHaveTextContent('Esc')
    expect(screen.getByRole('button', { name: '停止本次扫描' })).toBeEnabled()
  })

  it('does not invent a percentage or total when the scanner has not observed one', () => {
    const current = snapshot()
    current.progress!.total = null
    render(
      <ScannerScanningSection
        targetBinding={binding()}
        frozenTargetIssue={null}
        snapshot={current}
        onReturnToTargetSelection={vi.fn()}
        onSafeStop={vi.fn()}
      />,
    )
    expect(screen.getByRole('progressbar')).not.toHaveAttribute('value')
    expect(screen.getByRole('progressbar')).toHaveAccessibleName('已处理 128，总量待确认')
  })

  it('keeps missing binding and changed-target protection visible beside progress', () => {
    const back = vi.fn()
    render(
      <ScannerScanningSection
        targetBinding={null}
        frozenTargetIssue={{ title: '账户已切换', message: '请重新选择扫描目标' }}
        snapshot={snapshot()}
        onReturnToTargetSelection={back}
        onSafeStop={vi.fn()}
      />,
    )
    expect(screen.getByText(/本次扫描未选择目标账户/)).toHaveAttribute('role', 'alert')
    expect(screen.getByText('请重新选择扫描目标')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '返回准备步骤重新选择' }))
    expect(back).toHaveBeenCalledOnce()
  })

  it('renders diagnostic feedback inline within the scan actions bar alongside stop button', () => {
    render(
      <ScannerScanningSection
        targetBinding={binding()}
        frozenTargetIssue={null}
        snapshot={snapshot()}
        diagnosticFeedback={
          <button type="button" data-testid="scanning-diagnostic-trigger">
            画面扫描诊断
          </button>
        }
        onReturnToTargetSelection={vi.fn()}
        onSafeStop={vi.fn()}
      />,
    )
    const stopButton = screen.getByRole('button', { name: '停止本次扫描' })
    const actionsRow = stopButton.closest<HTMLElement>('.scanner-web__scan-actions')!
    expect(actionsRow).toBeInTheDocument()
    const diagnosticTrigger = screen.getByTestId('scanning-diagnostic-trigger')
    expect(actionsRow).toContainElement(diagnosticTrigger)
    expect(actionsRow).toContainElement(stopButton)
  })
})
