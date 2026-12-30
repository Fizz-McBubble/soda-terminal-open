import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { ScannerDiagnosticFeedback } from './ScannerDiagnosticFeedback'
import { setAppLocale } from '../i18n'
import { sanitizeScanDiagnostic } from '../scanner/diagnostics'

const makeReport = () =>
  sanitizeScanDiagnostic({
    schema: 1,
    reportId: crypto.randomUUID(),
    release: 'test',
    outcome: 'failed',
    code: 'panel_capture_timeout',
    stage: 'capture',
    counts: { processed: 4, total: null },
  })!

export function registerScannerDiagnosticReceiptCases() {
  it.each(['zh-CN', 'en'] as const)(
    'shows verified window facts in the failed scan’s diagnostic summary (%s)',
    (locale) => {
      setAppLocale(locale, { persist: false })
      const en = locale === 'en'
      const report = {
        ...makeReport(),
        stage: 'preflight',
        code: 'inventory_count_ocr_failed',
        environment: { width: 2130, height: 1190 },
        evidence: {
          clientKind: 'cloud',
          windowMode: 'borderless_fullscreen',
          windowTitle: 'private title',
        },
      }
      const { container, rerender } = render(<ScannerDiagnosticFeedback report={report} compact />)
      fireEvent.click(screen.getByText(en ? 'Diagnostics' : '查看诊断'))
      const summary = screen.getByLabelText(en ? 'Scan summary' : '本次扫描概况')
      expect(summary).toHaveTextContent(
        en
          ? 'Cloud ZZZ · Borderless (fills screen) · Game view 2130 × 1190'
          : '云绝 · 无边框铺满屏幕 · 画面 2130 × 1190',
      )
      expect(container).not.toHaveTextContent(/private title|独占|exclusive|borderless_/i)
      rerender(
        <ScannerDiagnosticFeedback
          report={{ ...report, evidence: { ...report.evidence, windowMode: 'unknown' } }}
          compact
        />,
      )
      fireEvent.click(screen.getByText(en ? 'Diagnostics' : '查看诊断'))
      expect(screen.getByLabelText(en ? 'Scan summary' : '本次扫描概况')).toHaveTextContent(
        en ? 'Display mode unconfirmed' : '显示模式未确认',
      )
      rerender(<ScannerDiagnosticFeedback report={{ ...report, evidence: {} }} compact />)
      expect(container).not.toHaveTextContent(
        /2130|云绝|Cloud ZZZ|显示模式未确认|Display mode unconfirmed/,
      )
    },
  )

  it('binds the receipt to exact submitted content when terminal details arrive with the same ID', async () => {
    const report = { ...makeReport(), code: 'scanner_failure' }
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            status: 'received',
            reportId: report.reportId,
            receivedAt: '2026-10-07T00:00:00Z',
          }),
        ),
      ),
    )
    const { rerender } = render(<ScannerDiagnosticFeedback report={report} />)
    fireEvent.click(screen.getByRole('button', { name: '反馈此问题' }))
    await waitFor(() => expect(screen.getByRole('button', { name: '已反馈' })).toBeDisabled())
    rerender(
      <ScannerDiagnosticFeedback
        report={{
          ...report,
          code: 'panel_capture_timeout',
          evidence: {
            diagnosticSource: 'terminal_details',
            acceptGateReason: 'required_core_missing',
          },
        }}
      />,
    )
    expect(screen.getByRole('button', { name: '反馈此问题' })).toBeEnabled()
    expect(screen.queryByText('回执编号')).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('ignores a stale pending receipt after the same attempt is enriched', async () => {
    const report = makeReport()
    let resolve!: (response: Response) => void
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(
        () =>
          new Promise<Response>((done) => {
            resolve = done
          }),
      ),
    )
    const { rerender } = render(<ScannerDiagnosticFeedback report={report} />)
    fireEvent.click(screen.getByRole('button', { name: '反馈此问题' }))
    rerender(
      <ScannerDiagnosticFeedback
        report={{ ...report, evidence: { acceptGateReason: 'required_core_missing' } }}
      />,
    )
    await act(async () =>
      resolve(
        new Response(
          JSON.stringify({
            status: 'received',
            reportId: report.reportId,
            receivedAt: '2026-10-07T00:00:00Z',
          }),
        ),
      ),
    )
    expect(screen.getByRole('button', { name: '反馈此问题' })).toBeEnabled()
    expect(screen.queryByText('回执编号')).not.toBeInTheDocument()
  })
}
