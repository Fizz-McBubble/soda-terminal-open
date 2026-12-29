import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { createAccount, setActiveAccount } from '../accounts/repository'
import { database } from '../db/database'
import { refreshScanBatchManifestPayloadHash } from '../domain/scanImportStaging'
import { sanitizeScanFeedbackPayload } from '../../deploy/cloudflare/scan-feedback.mjs'
import { lastScanDiagnosticKey, readScanFeedbackReceipt } from '../scanner/scanFeedback'
import {
  createScannerTargetAccountBinding,
  saveScannerTargetAccountBinding,
} from '../scanner/targetAccountBinding'
import { createScannerRuntimeSnapshot } from './scannerAssistantTestFixture'
import {
  cleanupScannerPageTestDatabase,
  createReadyScannerStaging,
  createScannerRuntimeCommands,
  resetScannerPageTestDatabase,
} from './scannerAssistantPageTestSupport'

const runtime = vi.hoisted(() => ({ snapshot: {} as Record<string, unknown> }))
const commands = createScannerRuntimeCommands(vi.fn)
vi.mock('../scanner/runtimeHooks', () => ({
  useScannerAssistantRuntime: () => ({ snapshot: runtime.snapshot, commands }),
}))
// jsdom uses the existing disclosure fallback; native top-layer positioning is checked in Chrome.
vi.mock('../components/ExplanationPopover', () => import('../testing/ExplanationPopoverStub'))
vi.mock('../scanner/detailEvidenceClient', () => ({
  requestScannerDetailEvidence: vi.fn().mockRejectedValue(new Error('sample image unavailable')),
}))

describe('completed scan with rejected OCR records', () => {
  beforeAll(async () => {
    // Load the real lazy route before measuring the feedback interaction.
    await import('./ScannerAssistantPage')
  })
  beforeEach(async () => {
    vi.clearAllMocks()
    await resetScannerPageTestDatabase()
    window.history.pushState({}, '', '/system/scanner')
  })
  afterEach(async () => {
    vi.unstubAllGlobals()
    await cleanupScannerPageTestDatabase()
  })

  it.each([
    'missing-fields',
    'invalid-only',
    'missing-fields-without-native',
    'substat-gap',
  ] as const)(
    'offers useful opt-in diagnostics, retry and persistent receipt for %s without importing',
    { timeout: 25_000 },
    async (kind) => {
      const user = userEvent.setup()
      const account = await createAccount('诊断回归测试', database, { id: 'account-review-test' })
      await setActiveAccount(account.id, database)
      const binding = createScannerTargetAccountBinding({ account, baselineDiscCount: 0 })
      saveScannerTargetAccountBinding(binding)
      const missingFields = kind === 'missing-fields' || kind === 'missing-fields-without-native'
      const internalGap = kind === 'substat-gap'
      const staging = createReadyScannerStaging(missingFields ? 12 : 1)
      const blocked = missingFields ? 11 : 1
      for (const item of staging.items.slice(0, blocked)) {
        item.candidate = structuredClone(item.candidate)
        if (internalGap) {
          item.candidate = {
            ...item.candidate,
            slot: 1,
            level: 0,
            mainStat: 'hp_flat',
            mainStatValue: 550,
            subStats: [
              { stat: null, value: null, upgrades: null, rawText: '', confidence: 'low' },
              {
                stat: 'atk_flat',
                value: 19,
                upgrades: 0,
                rawText: '攻击力 19',
                confidence: 'high',
              },
              {
                stat: 'crit_rate',
                value: 2.4,
                upgrades: 0,
                rawText: '暴击率 2.4%',
                confidence: 'high',
              },
              {
                stat: 'crit_dmg',
                value: 4.8,
                upgrades: 0,
                rawText: '暴击伤害 4.8%',
                confidence: 'high',
              },
            ],
          }
          item.fields = {
            'subStats.0': {
              rawText: '',
              normalizedValue: null,
              confidence: 'low',
              rule: 'ppocrv6_domain_diagnostic',
              source: 'upstream-detail-roi',
              evidence: ['root=substats_incomplete', 'diagnostic=substat_domain_incomplete'],
            },
          }
        } else if (missingFields) {
          item.candidate.setId = null
          item.candidate.setName = 'private-unrecognized-name'
          item.candidate.subStats[0].value = null
        } else item.candidate.mainStatValue = 98765
      }
      staging.batch.manifest = refreshScanBatchManifestPayloadHash(staging.batch, staging.items)
      runtime.snapshot = {
        ...createScannerRuntimeSnapshot('completed'),
        summary: {
          reliable: staging.items.length,
          needsReview: 0,
          unreadable: 0,
          uniqueRecords: staging.items.length,
          resultStatus: 'ready_for_review',
          resultFileHandle: 'local-staging.json',
        },
        diagnostics: {
          reportId: '54f4351c-3ef6-4fc6-9493-7073c8114287',
          outcome: 'completed',
          code: 'none',
          stage: 'result',
          versions: { helper: '2.3.9', ocr: 'PP-OCRv6' },
          counts: { processed: staging.items.length, total: staging.items.length, failed: 0 },
          durationMs: 12000,
          environment: { width: 2560, height: 1440 },
          evidence: {},
        },
      }
      if (kind === 'missing-fields-without-native') delete runtime.snapshot.diagnostics
      if (kind === 'missing-fields' && process.env.SODA_SCANNER_REVIEW_FIXTURE) {
        const path = process.env.SODA_SCANNER_REVIEW_FIXTURE
        mkdirSync(dirname(path), { recursive: true })
        writeFileSync(
          path,
          JSON.stringify({ snapshot: runtime.snapshot, staging, account, binding }),
        )
      }
      commands.requestResultStaging.mockResolvedValue(staging)
      const requests: Record<string, unknown>[] = []
      const fetcher = vi.fn(async (_input: unknown, init?: RequestInit) => {
        const report = JSON.parse(String(init?.body))
        requests.push(report)
        expect(sanitizeScanFeedbackPayload(report)).toEqual({ ok: true, record: report })
        return requests.length === 1
          ? new Response('temporary failure', { status: 503 })
          : new Response(
              JSON.stringify({
                status: 'received',
                reportId: report.reportId,
                receivedAt: '2026-10-09T12:00:00.000Z',
              }),
              { status: 201 },
            )
      })
      vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = input instanceof Request ? input.url : String(input)
        if (new URL(url, window.location.href).pathname === '/_soda/scan-feedback') {
          expect(init).toMatchObject({ method: 'POST', credentials: 'omit' })
          return fetcher(input, init)
        }
        // App startup may request its own assets/telemetry. Those calls are not
        // diagnostic uploads and must not consume the feedback retry fixture.
        return new Response(null, { status: 404 })
      })
      const before = await database.accounts.toArray()
      const view = render(<App />)
      await screen.findByText(new RegExp(`${blocked} 张需要校准`), {}, { timeout: 10_000 })
      expect(
        screen.getByLabelText('扫描步骤').querySelector('[aria-current="step"]'),
      ).toHaveTextContent('导入')
      expect(screen.getByLabelText('未通过检查的原因')).toHaveTextContent(
        missingFields
          ? '套装名称未确认：11 张'
          : internalGap
            ? '副词条信息不完整：1 张'
            : '词条或等级校验未通过：1 张',
      )
      expect(screen.getByLabelText('未通过检查的原因').closest('details')).toBeNull()
      expect(screen.getByLabelText('未通过检查的原因')).toBeVisible()
      expect(screen.queryByRole('button', { name: '导入' })).not.toBeInTheDocument()
      expect(fetcher).not.toHaveBeenCalled()
      const feedbackActions = document.querySelector<HTMLElement>('.scanner-import-review__footer')!
      await user.click(within(feedbackActions).getByText('查看诊断', { selector: 'summary' }))
      expect(screen.getAllByRole('button', { name: '反馈此问题' })).toHaveLength(1)
      await user.click(screen.getByRole('button', { name: '反馈此问题' }))
      await screen.findByText('反馈发送未完成，请重试。')
      await user.click(screen.getByRole('button', { name: '反馈此问题' }))
      await screen.findByText('反馈已收到，谢谢。')
      expect(requests[1]).toMatchObject({
        code: 'scan_import_review_required',
        outcome: 'failed',
        stage: 'import',
        counts: { reviewRequired: blocked },
        versions: kind === 'missing-fields-without-native' ? {} : { helper: '2.3.9' },
      })
      expect(requests[1].versions).toEqual(
        kind === 'missing-fields-without-native' ? {} : { helper: '2.3.9', ocr: 'PP-OCRv6' },
      )
      if (internalGap)
        expect(requests[1].counts).toMatchObject({
          subInternalGap: 1,
          parserIncomplete: 1,
          subNameMissing: 1,
          subValueMissing: 1,
          subUpgradesMissing: 1,
        })
      expect(JSON.stringify(requests)).not.toMatch(
        /private-unrecognized-name|98765|account-review-test|detailPath|rawText/,
      )
      expect(JSON.parse(localStorage.getItem(lastScanDiagnosticKey)!)).toMatchObject(requests[1])
      expect(
        readScanFeedbackReceipt(JSON.parse(localStorage.getItem(lastScanDiagnosticKey)!)),
      ).toMatchObject({ receivedAt: '2026-10-09T12:00:00.000Z' })
      view.unmount()
      render(<App />)
      // Remount first rehydrates the account and scan staging. Wait for that existing route
      // readiness signal before asserting the receipt; a missing receipt must still fail.
      await screen.findByText(new RegExp(`${blocked} 张需要校准`), {}, { timeout: 10_000 })
      const restoredActions = document.querySelector<HTMLElement>('.scanner-import-review__footer')!
      await user.click(within(restoredActions).getByText('查看诊断', { selector: 'summary' }))
      await waitFor(() => expect(screen.getByRole('button', { name: '已反馈' })).toBeDisabled())
      expect(requests).toHaveLength(2)
      expect(await database.accounts.toArray()).toEqual(before)
      expect(await database.accountDriveDiscs.count()).toBe(0)
      await user.click(screen.getByRole('button', { name: '放弃' }))
      await screen.findByRole('heading', { name: '画面扫描已连接' })
      expect(screen.queryByRole('region', { name: '本次任务' })).not.toBeInTheDocument()
      expect(
        screen.getByLabelText('扫描步骤').querySelector('[aria-current="step"]'),
      ).toHaveTextContent('准备')
      expect(screen.getByLabelText('选择本机文件（JSON）')).toBeEnabled()
      expect(screen.getByRole('button', { name: '开始扫描' })).toBeEnabled()
      expect(screen.queryByRole('button', { name: '已反馈' })).not.toBeInTheDocument()
      expect(commands.startScan).not.toHaveBeenCalled()
    },
  )
})
