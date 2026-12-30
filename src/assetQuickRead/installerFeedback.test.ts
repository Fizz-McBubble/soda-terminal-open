import { describe, expect, it, vi } from 'vitest'
import {
  createInstallerDownloadFeedbackReport,
  InstallerDownloadError,
} from '../scanner/installerDownload'
import { sanitizeScanFeedbackPayload } from '../../deploy/cloudflare/scan-feedback.mjs'
import {
  consumeInstallerFeedbackFragment,
  readInstallerReceipt,
  readLastInstallerReceipt,
  installerReceiptStorageKey,
  sanitizeInstallerFeedback,
  saveInstallerReceipt,
  submitInstallerFeedback,
  type InstallerFeedbackReport,
} from './installerFeedback'

const sampleReport: InstallerFeedbackReport = {
  schema: 1,
  tool: 'asset_quick_read_installer',
  reportId: 'c7b28014-9ff5-4e3a-96e0-20f781df03aa',
  installerVersion: '1.0.9',
  stage: 'protocol',
  code: 'protocol_download_timeout',
  durationMs: 42000,
  attempts: [
    {
      item: 0,
      source: 'github_raw',
      code: 'request_started',
      elapsedMs: 50,
    },
    {
      item: 0,
      source: 'github_raw',
      code: 'protocol_download_timeout',
      elapsedMs: 20000,
    },
  ],
}

describe('installerFeedback sanitization and fragment consumption', () => {
  it('requires owned fields and keeps nested private details out of the accepted report', () => {
    for (const raw of [
      Object.create(sampleReport),
      { ...sampleReport, attempts: [{ ...sampleReport.attempts[0], url: 'private' }] },
      { ...sampleReport, failure: Object.create({ operation: 'copy', kind: 'access_denied' }) },
    ]) {
      expect(sanitizeInstallerFeedback(raw)).toBeNull()
      expect(sanitizeScanFeedbackPayload(raw)).toEqual({ status: 400 })
    }
    const clean = sanitizeInstallerFeedback(sampleReport)
    expect(clean).toEqual(sampleReport)
    expect(clean?.attempts[0]).not.toBe(sampleReport.attempts[0])
  })

  it('keeps dynamic download versions and identity strict on both sides without promoting them to native releases', () => {
    const report = createInstallerDownloadFeedbackReport({
      tool: 'asset_quick_read_installer',
      installerVersion: '1.2.1',
      expectedSize: 65536,
      expectedSha256: 'a'.repeat(64),
      durationMs: 10,
      error: new InstallerDownloadError(new Error('private transport error'), {
        code: 'installer_download_request_failed',
        phase: 'range',
        bytesReceived: 0,
        attemptCount: 1,
        waitReason: 'none',
        httpStatus: 404,
      }),
    })
    for (const installerVersion of ['1.2.1', '1.3.0', '2.0.0', '999.999.999']) {
      const current = { ...report, installerVersion }
      expect(sanitizeInstallerFeedback(current)).toEqual(current)
      expect(sanitizeScanFeedbackPayload(current)).toMatchObject({ ok: true, record: current })
      const replaceState = vi.fn()
      expect(
        consumeInstallerFeedbackFragment(
          {
            hash: `#${encodeURIComponent(JSON.stringify(current))}`,
            pathname: '/installer-feedback',
          },
          { replaceState },
        ),
      ).toEqual(current)
      expect(replaceState).toHaveBeenCalledWith(null, '', '/installer-feedback')
    }
    const invalidReports = [
      ...[
        '1.2',
        '1.2.1.0',
        '01.2.1',
        '1.02.1',
        '1.2.01',
        '1000.2.1',
        '1.2.1-beta',
        '1.2.1+private',
        '1.2.1\n',
        '1'.repeat(4097),
      ].map((installerVersion) => ({ ...report, installerVersion })),
      { ...report, tool: 'unknown_installer' },
      { ...report, reportId: 'private' },
      { ...report, stage: 'verify' },
      { ...report, code: 'installer_download_invented' },
      { ...report, code: 'protocol_download_timeout' },
      { ...report, attempts: sampleReport.attempts },
      { ...report, failure: { operation: 'prepare', kind: 'access_denied' } },
      { ...report, download: undefined },
      { ...report, download: null },
      { ...report, download: {} },
      { ...report, download: { ...report.download, expectedRelease: undefined } },
      { ...report, download: { ...report.download, expectedRelease: { size: 65536 } } },
      {
        ...report,
        download: { ...report.download, expectedRelease: { size: 1, sha256: 'a'.repeat(64) } },
      },
      {
        ...report,
        download: {
          ...report.download,
          expectedRelease: { size: 1_073_741_825, sha256: 'a'.repeat(64) },
        },
      },
      {
        ...report,
        download: { ...report.download, expectedRelease: { size: 65536, sha256: 'A'.repeat(64) } },
      },
      {
        ...report,
        download: { ...report.download, expectedRelease: { size: 65536, sha256: 'a'.repeat(63) } },
      },
      {
        ...report,
        download: {
          ...report.download,
          expectedRelease: { ...report.download.expectedRelease, url: 'private' },
        },
      },
      { ...report, download: { ...report.download, path: 'private' } },
      { ...report, rawError: 'private' },
    ]
    for (const invalid of invalidReports) {
      expect(sanitizeInstallerFeedback(invalid)).toBeNull()
      expect(sanitizeScanFeedbackPayload(invalid)).toEqual({ status: 400 })
      const replaceState = vi.fn()
      expect(
        consumeInstallerFeedbackFragment(
          {
            hash: `#${encodeURIComponent(JSON.stringify(invalid))}`,
            pathname: '/installer-feedback',
          },
          { replaceState },
        ),
      ).toBeNull()
      expect(replaceState).toHaveBeenCalledWith(null, '', '/installer-feedback')
    }
  })

  it('accepts the fixed official archive source without accepting arbitrary hosts or paths', () => {
    const report = {
      ...sampleReport,
      attempts: [{ item: 0, source: 'github_archive', code: 'verified', elapsedMs: 50 }],
    }
    expect(sanitizeInstallerFeedback(report)).toEqual(report)
    for (const source of ['https://untrusted.example/archive', 'private-path', 'github_mirror'])
      expect(
        sanitizeInstallerFeedback({
          ...report,
          attempts: [{ ...report.attempts[0], source }],
        }),
      ).toBeNull()
  })
  it('accepts scanner installation diagnostics while rejecting cross-tool facts', () => {
    const scanner = {
      ...sampleReport,
      tool: 'screen_scanner_installer',
      installerVersion: '1.1.6',
      stage: 'verify',
      code: 'runtime_health_probe_timeout',
      attempts: [],
    }
    for (const installerVersion of ['1.1.6', '1.2.0']) {
      const report = { ...scanner, installerVersion }
      expect(sanitizeInstallerFeedback(report)).toEqual(report)
      const replaceState = vi.fn()
      expect(
        consumeInstallerFeedbackFragment(
          {
            hash: `#${encodeURIComponent(JSON.stringify(report))}`,
            pathname: '/installer-feedback',
          },
          { replaceState },
        ),
      ).toEqual(report)
      expect(replaceState).toHaveBeenCalledWith(null, '', '/installer-feedback')
    }
    for (const patch of [
      { stage: 'protocol' },
      { code: 'protocol_download_timeout' },
      { installerVersion: '1.0.9' },
      { installerVersion: '9.9.9' },
      { attempts: sampleReport.attempts },
      { path: 'private-path' },
      { rawerror: 'private-error' },
    ])
      expect(sanitizeInstallerFeedback({ ...scanner, ...patch })).toBeNull()
    expect(sanitizeInstallerFeedback({ ...sampleReport, code: scanner.code })).toBeNull()
  })
  it('accepts valid installer feedback DTO', () => {
    const safe = sanitizeInstallerFeedback(sampleReport)
    expect(safe).not.toBeNull()
    expect(safe?.reportId).toBe(sampleReport.reportId)
    expect(safe?.tool).toBe('asset_quick_read_installer')
  })

  it('accepts reviewed native versions without allowing arbitrary native versions', () => {
    for (const installerVersion of [
      '1.0.9',
      '1.1.0',
      '1.2.0',
      '1.2.1',
      '1.2.2',
      '1.2.3',
      '1.2.4',
      '1.2.5',
      '1.2.6',
      '1.2.7',
      '1.2.8',
      '1.2.9',
      '1.3.0',
      '1.3.1',
      '1.3.2',
      '1.3.3',
    ]) {
      const report = { ...sampleReport, installerVersion }
      expect(sanitizeInstallerFeedback(report)).toEqual(report)
      expect(sanitizeScanFeedbackPayload(report)).toMatchObject({ ok: true, record: report })
      expect(
        consumeInstallerFeedbackFragment(
          {
            hash: `#${encodeURIComponent(JSON.stringify(report))}`,
            pathname: '/installer-feedback',
          },
          { replaceState: vi.fn() },
        ),
      ).toEqual(report)
    }

    for (const invalidVersion of ['1.2.10', '1.3.4', '1.4.0', '2.0.0', '0.9.0', '1.0.0.0']) {
      expect(
        sanitizeInstallerFeedback({ ...sampleReport, installerVersion: invalidVersion }),
      ).toBeNull()
    }
    for (const patch of [{ bridgeVersion: '1.2.0' }, { protocolVersion: '3.3' }]) {
      expect(
        sanitizeInstallerFeedback({ ...sampleReport, installerVersion: '1.3.0', ...patch }),
      ).toBeNull()
    }
  })

  it('strictly rejects sensitive and unknown fields', () => {
    const sensitiveKeys = [
      'processId',
      'executableSha256',
      'registration_identity',
      'localpath',
      'URLs',
      'rawerror',
      'account',
      'traffic',
      'environment',
      'release',
    ]
    for (const key of sensitiveKeys) {
      const copy = { ...sampleReport, [key]: 'secret' }
      expect(sanitizeInstallerFeedback(copy)).toBeNull()
    }
  })

  it('accepts bounded browser-download facts and rejects URLs, paths and unbounded values', () => {
    const report = {
      ...sampleReport,
      stage: 'prepare',
      code: 'installer_download_rate_limited',
      attempts: [],
      download: {
        phase: 'range',
        bytesReceived: 12_582_912,
        attemptCount: 7,
        waitReason: 'rate_limit',
        httpStatus: 429,
        expectedRelease: {
          size: 100_172_302,
          sha256: '7ac9c27ba9ad47c72fba214ec8f4209d9803a13d5b8372b579c4bad96c55f435',
        },
      },
    }
    expect(sanitizeInstallerFeedback(report)).toEqual(report)
    for (const download of [
      { ...report.download, url: 'https://private.invalid/file' },
      { ...report.download, token: 'private' },
      { ...report.download, path: 'C:/private/file.exe' },
      { ...report.download, phase: 'raw_request' },
      { ...report.download, waitReason: 'forever' },
      { ...report.download, httpStatus: 201 },
      { ...report.download, bytesReceived: 1_073_741_825 },
      { ...report.download, attemptCount: 1025 },
      {
        ...report.download,
        expectedRelease: { ...report.download.expectedRelease, url: 'private' },
      },
      {
        ...report.download,
        expectedRelease: { ...report.download.expectedRelease, sha256: 'private' },
      },
    ])
      expect(sanitizeInstallerFeedback({ ...report, download })).toBeNull()
  })

  it('rejects unclassified codes or invalid stages', () => {
    expect(sanitizeInstallerFeedback({ ...sampleReport, code: 'raw_io_exception' })).toBeNull()
    expect(sanitizeInstallerFeedback({ ...sampleReport, stage: 'arbitrary_stage' })).toBeNull()
  })

  it('consumes fragment synchronously and removes it with history.replaceState before tasks', () => {
    const encoded = encodeURIComponent(JSON.stringify(sampleReport))
    const mockLocation = {
      hash: `#${encoded}`,
      pathname: '/installer-feedback',
    }
    const replaceState = vi.fn()
    const mockHistory = { replaceState }

    const report = consumeInstallerFeedbackFragment(mockLocation, mockHistory)
    expect(report).toEqual(sampleReport)
    expect(replaceState).toHaveBeenCalledWith(null, '', '/installer-feedback')
  })

  it('clears malicious or invalid fragment and returns null without error or raw output', () => {
    const mockLocation = {
      hash: '#malformed%invalid%json',
      pathname: '/installer-feedback',
    }
    const replaceState = vi.fn()
    const mockHistory = { replaceState }

    const report = consumeInstallerFeedbackFragment(mockLocation, mockHistory)
    expect(report).toBeNull()
    expect(replaceState).toHaveBeenCalledWith(null, '', '/installer-feedback')
  })

  it('saves and reads receipt correctly with exact report matching', () => {
    const storage = new Map<string, string>()
    const mockStorage = {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => storage.set(k, v),
      removeItem: (k: string) => storage.delete(k),
      clear: () => storage.clear(),
      length: 0,
      key: () => null,
    } as Storage

    expect(readInstallerReceipt(sampleReport, mockStorage)).toBeNull()
    const receipt = { report: sampleReport, receivedAt: '2026-10-12T12:00:00.000Z' }
    saveInstallerReceipt(receipt, mockStorage)
    expect(readLastInstallerReceipt(mockStorage)).toEqual(receipt)
    expect(readInstallerReceipt(sampleReport, mockStorage)).toEqual(receipt)

    // Different report does not match receipt
    const otherReport = { ...sampleReport, reportId: '00000000-0000-4000-8000-000000000002' }
    expect(readInstallerReceipt(otherReport, mockStorage)).toBeNull()
  })

  it.each([
    'null',
    '[]',
    '{',
    JSON.stringify({ report: sampleReport, receivedAt: 'invalid' }),
    JSON.stringify({
      report: { ...sampleReport, privatePath: 'private' },
      receivedAt: '2026-10-15T00:00:00Z',
    }),
    JSON.stringify({ report: sampleReport, receivedAt: '2026-10-15T00:00:00Z', extra: 'private' }),
    ' '.repeat(5000),
  ])('rejects malformed or untrusted stored history safely', (raw) => {
    const storage = {
      getItem: (key: string) => (key === installerReceiptStorageKey ? raw : null),
    } as Storage
    expect(readLastInstallerReceipt(storage)).toBeNull()
  })

  it('keeps unavailable local storage a safe empty history', () => {
    const storage = {
      getItem: () => {
        throw new Error('storage blocked')
      },
    } as unknown as Storage
    expect(readLastInstallerReceipt(storage)).toBeNull()
  })

  it('submits feedback with credentials omit and returns receipt on success', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        status: 'received',
        reportId: sampleReport.reportId,
        receivedAt: '2026-10-12T12:00:00.000Z',
      }),
    })

    const receipt = await submitInstallerFeedback(
      sampleReport,
      mockFetch as unknown as typeof fetch,
    )
    expect(receipt.report.reportId).toBe(sampleReport.reportId)
    expect(receipt.receivedAt).toBe('2026-10-12T12:00:00.000Z')

    expect(mockFetch).toHaveBeenCalledWith(
      '/_soda/scan-feedback',
      expect.objectContaining({
        method: 'POST',
        credentials: 'omit',
        body: JSON.stringify(sampleReport),
      }),
    )
  })

  it('throws on network failure or invalid receipt without crashing', async () => {
    const failFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 503,
    })

    await expect(
      submitInstallerFeedback(sampleReport, failFetch as unknown as typeof fetch),
    ).rejects.toThrow('retry')
  })
})

it('preserves finite installer failure facts and rejects private or invented extensions', () => {
  const failure = { operation: 'delete_preflight', kind: 'read_only', nativeErrorCode: 5 }
  expect(sanitizeInstallerFeedback({ ...sampleReport, failure })?.failure).toEqual(failure)
  expect(
    sanitizeInstallerFeedback({
      ...sampleReport,
      failure: { ...failure, path: 'C:/private/file.dll' },
    }),
  ).toBeNull()
  expect(
    sanitizeInstallerFeedback({ ...sampleReport, failure: { ...failure, nativeErrorCode: 65536 } }),
  ).toBeNull()
  expect(
    sanitizeInstallerFeedback({
      ...sampleReport,
      failure: { ...failure, kind: 'private_message' },
    }),
  ).toBeNull()
  expect(
    sanitizeInstallerFeedback({ ...sampleReport, tool: 'screen_scanner_installer', failure }),
  ).toBeNull()
  expect(sanitizeInstallerFeedback(sampleReport)?.failure).toBeUndefined()
})
it('keeps only a valid explicit language when stripping the installer report fragment', () => {
  const replaceState = vi.fn()
  expect(
    consumeInstallerFeedbackFragment(
      {
        hash: '#invalid',
        pathname: '/installer-feedback',
        search: '?locale=en-US&unrelated=discarded',
      },
      { replaceState },
    ),
  ).toBeNull()
  expect(replaceState).toHaveBeenCalledWith(null, '', '/installer-feedback?lang=en')
})
