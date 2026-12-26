import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import test from 'node:test'
import { assertBrowserBuildReceipt, assertScannerDistribution, prepare } from './prepare.mjs'
import { assetQuickReadInstallerRelease } from './asset-quick-read-release.mjs'
import { assetQuickReadInstallerReleasePath } from './asset-quick-read-installer.mjs'

const origin = 'https://sodaterminal.com'

test('quick-read proxy is packaged and routed before assets without a static executable', async () => {
  const root = await mkdtemp(join(tmpdir(), 'soda-quick-read-package-'))
  try {
    const dist = await fixture(root),
      out = join(root, 'candidate')
    const report = await prepare({
      dist,
      out,
      origin,
      customDomain: 'sodaterminal.com',
      radioNamespaceId: '1'.repeat(32),
    })
    const config = JSON.parse(await readFile(join(out, 'wrangler.json'), 'utf8'))
    assert.deepEqual(config.kv_namespaces, [{ binding: 'SODA_RADIO', id: '1'.repeat(32) }])
    assert(config.assets.run_worker_first.includes('/'))
    assert(config.assets.run_worker_first.includes('/loadouts/team'))
    assert(config.assets.run_worker_first.includes('/downloads/Soda-Asset-Quick-Read-Setup.exe'))
    assert(config.assets.run_worker_first.includes('/downloads/asset-quick-read-release.v1.json'))
    assert(config.assets.run_worker_first.includes('/downloads/Soda-Scanner-Setup.exe'))
    assert(config.assets.run_worker_first.includes('/_soda/*'))
    assert.deepEqual(config.routes, [{ pattern: 'sodaterminal.com', custom_domain: true }])
    assert.equal(report.assetQuickReadInstallerProxy.size, assetQuickReadInstallerRelease.size)
    for (const path of [
      'deploy/cloudflare/asset-quick-read-installer.mjs',
      'deploy/cloudflare/asset-quick-read-release.mjs',
      'src/assetQuickRead/releaseManifest.json',
      'deploy/cloudflare/sponsor-claims.mjs',
      'deploy/cloudflare/sponsor-products.mjs',
      'deploy/cloudflare/sponsor-claims.sql',
    ])
      assert((await readFile(join(out, path))).length > 0)
    const { createEdge } = await import(pathToFileURL(join(out, 'deploy/cloudflare/edge.mjs')).href)
    let fetched
    const edge = createEdge({
      fetcher: async (url) => {
        fetched = url
        return new Response(null, {
          headers: {
            'content-type': 'application/octet-stream',
            'content-length': String(assetQuickReadInstallerRelease.size),
          },
        })
      },
    })
    const response = await edge.fetch(
      new Request(`${origin}/downloads/Soda-Asset-Quick-Read-Setup.exe`, { method: 'HEAD' }),
      {
        ASSETS: {
          fetch: () => {
            throw new Error('must not fall back to assets')
          },
        },
      },
    )
    assert.equal(response.status, 200)
    assert.equal(fetched, report.assetQuickReadInstallerProxy.url)
    const manifest = await edge.fetch(
      new Request(new URL(assetQuickReadInstallerReleasePath, origin), {
        headers: { accept: 'text/html,application/xhtml+xml' },
      }),
      { ASSETS: { fetch: () => new Response('<!doctype html>') } },
    )
    assert.equal(manifest.status, 200)
    assert.match(manifest.headers.get('content-type') ?? '', /^application\/json/u)
    assert.equal(manifest.headers.get('cache-control'), 'no-store')
    assert.deepEqual(await manifest.json(), assetQuickReadInstallerRelease)
    assert(!report.files.some((file) => file.path.endsWith('.exe')))
    await mkdir(join(dist, 'downloads'))
    const bytes = new Uint8Array([0x4d, 0x5a, 1, 2, 3, 4, 5, 6])
    await writeFile(join(dist, 'downloads/Soda-Asset-Quick-Read-Setup.exe'), bytes)
    await assert.rejects(
      prepare({ dist, out: join(root, 'invalid'), origin }),
      /asset_quick_read_installer_size_mismatch/,
    )
    assert.deepEqual(
      new Uint8Array(await readFile(join(dist, 'downloads/Soda-Asset-Quick-Read-Setup.exe'))),
      bytes,
    )
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
test('prepared Worker entry exposes only the unchanged production handler and preserves its limits', async () => {
  const root = await mkdtemp(join(tmpdir(), 'soda-worker-entry-'))
  try {
    const dist = await fixture(root),
      out = join(root, 'candidate')
    await prepare({ dist, out, origin })
    const config = JSON.parse(await readFile(join(out, 'wrangler.json'), 'utf8'))
    assert.equal(config.main, './deploy/cloudflare/worker-entry.mjs')
    const entry = await import(new URL(config.main, pathToFileURL(join(out, 'wrangler.json'))))
    const edge = await import(pathToFileURL(join(out, 'deploy/cloudflare/edge.mjs')))
    assert.deepEqual(Object.keys(entry), ['default'])
    assert.equal(typeof edge.createEdge, 'function')
    assert.equal(typeof edge.allowedImage, 'function')
    assert.equal(edge.downloadRequestBudgetPerMinute, 192)
    assert.equal(entry.default, edge.default)
    assert.equal(typeof entry.default.fetch, 'function')
    const env = {
      SODA_RELEASE_ID: 'statistics-package-test',
      ASSETS: { fetch: () => new Response('static-asset') },
    }
    const request = (path, init) => new Request(`${origin}${path}`, init)
    const health = await entry.default.fetch(request('/_soda/health'), env)
    assert.equal((await health.json()).releaseId, env.SODA_RELEASE_ID)
    assert.equal(
      (await entry.default.fetch(request('/api/calculation/tasks', { method: 'POST' }), env))
        .status,
      410,
    )
    for (const path of ['/.env', '/src/main.tsx', '/private/a', '/_soda/usage'])
      assert.equal((await entry.default.fetch(request(path), env)).status, 404, path)
    assert.equal(
      await (await entry.default.fetch(request('/assets/app.js'), env)).text(),
      'static-asset',
    )
    // Invalid queries fail before any upstream request, while still consuming
    // the real default handler's bounded download budget.
    const downloadRequest = () =>
      request('/downloads/Soda-Scanner-Setup.exe?synthetic-entry-check=1', {
        method: 'HEAD',
        headers: { 'cf-connecting-ip': '192.0.2.1' },
      })
    for (let index = 0; index < 192; index += 1)
      assert.equal((await entry.default.fetch(downloadRequest(), env)).status, 400)
    const limited = await entry.default.fetch(downloadRequest(), env)
    assert.equal(limited.status, 429)
    assert.match(limited.headers.get('retry-after'), /^[1-9]\d*$/u)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
async function fixture(root) {
  const dist = join(root, 'dist')
  await mkdir(join(dist, 'assets'), { recursive: true })
  const files = {
    '/index.html':
      '<meta name="soda-bundle-entry" content="browser-compute"><meta name="soda-compute-mode" content="browser">',
    '/assets/app.js': 'new Worker("/assets/query-worker.js")',
    '/assets/query-worker.js': 'self.onmessage = () => {}',
  }
  for (const [path, source] of Object.entries(files))
    await writeFile(join(dist, path.slice(1)), source)
  await writeFile(
    join(dist, 'offline-shell-manifest.json'),
    JSON.stringify({
      releaseId: 'statistics-package-test',
      browserCompute: true,
      computeWorker: '/assets/query-worker.js',
      assets: Object.keys(files),
      criticalAssets: Object.keys(files),
      criticalAssetSha256: Object.fromEntries(
        Object.entries(files).map(([path, source]) => [
          path,
          createHash('sha256').update(source).digest('hex'),
        ]),
      ),
    }),
  )
  return dist
}

test('packaged CSP covers every quick-read port without unrelated origins or wildcard access', async () => {
  const client = await readFile(
    new URL('../../src/assetQuickRead/bridgeClient.ts', import.meta.url),
    'utf8',
  )
  const headers = await readFile(new URL('./static-headers.txt', import.meta.url), 'utf8')
  const endpoints = [...new Set(client.match(/http:\/\/127\.0\.0\.1:\d+/gu))]
  assert.equal(endpoints.length, 3)
  for (const source of [headers]) {
    const connections = source.match(/connect-src ([^;]+)/u)?.[1].split(' ')
    assert.deepEqual(
      new Set(connections),
      new Set(["'self'", 'http://127.0.0.1:43127', ...endpoints]),
    )
  }
})

test('only versioned Inter font paths receive the long font cache policy', async () => {
  const headers = await readFile(new URL('./static-headers.txt', import.meta.url), 'utf8')
  const rules = headers.replaceAll('\r', '').split('\n\n')
  assert.deepEqual(
    rules
      .filter((rule) => rule.startsWith('/assets/') && rule.includes('woff2'))
      .map((rule) => rule.trim()),
    ['/assets/inter-latin-*.woff2\n  Cache-Control: public, max-age=31536000, immutable'],
  )
})

test('explicit production switch enables custom logs without invocation logs/traces or CSP expansion', async () => {
  const root = await mkdtemp(join(tmpdir(), 'soda-usage-package-'))
  try {
    const dist = await fixture(root)
    const out = join(root, 'enabled')
    await prepare({ dist, out, origin, usageStatistics: true })
    const config = JSON.parse(await readFile(join(out, 'wrangler.json'), 'utf8'))
    assert.deepEqual(config.vars, {
      SODA_RELEASE_ID: 'statistics-package-test',
      SODA_USAGE_STATISTICS: 'enabled',
      SODA_PUBLIC_ORIGIN: origin,
    })
    assert.deepEqual(config.observability, {
      enabled: true,
      logs: { enabled: true, invocation_logs: false, head_sampling_rate: 1 },
      traces: { enabled: false },
    })
    assert(config.assets.run_worker_first.includes('/_soda/*'))
    const headers = await readFile(join(out, 'web/_headers'), 'utf8')
    assert.equal(headers.match(/script-src ([^;]+)/u)?.[1], "'self'")
    assert.equal(
      headers.match(/connect-src ([^;]+)/u)?.[1],
      "'self' http://127.0.0.1:43127 http://127.0.0.1:50609 http://127.0.0.1:46009 http://127.0.0.1:46010",
    )
    assert.equal(config.analytics_engine_datasets, undefined)
    assert.equal(config.d1_databases, undefined)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('default and explicit disabled recovery packages cannot inherit collection env', async () => {
  const root = await mkdtemp(join(tmpdir(), 'soda-usage-recovery-'))
  try {
    const dist = await fixture(root)
    for (const [name, options] of [
      ['default', {}],
      ['recovery', { usageStatistics: false, origin }],
    ]) {
      const out = join(root, name)
      await prepare({ dist, out, ...options })
      const config = JSON.parse(await readFile(join(out, 'wrangler.json'), 'utf8'))
      assert.equal(config.d1_databases, undefined)
      assert.deepEqual(config.vars, { SODA_RELEASE_ID: 'statistics-package-test' })
      assert.deepEqual(config.observability, {
        enabled: false,
        logs: { enabled: false, invocation_logs: false, head_sampling_rate: 1 },
        traces: { enabled: false },
      })
    }
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('the owned domain is the sole public route and workers.dev stays disabled', async () => {
  const root = await mkdtemp(join(tmpdir(), 'soda-owned-domain-'))
  try {
    const dist = await fixture(root)
    const out = join(root, 'enabled')
    await prepare({
      dist,
      out,
      origin: 'https://sodaterminal.com',
      usageStatistics: true,
      customDomain: 'sodaterminal.com',
    })
    const config = JSON.parse(await readFile(join(out, 'wrangler.json'), 'utf8'))
    assert.deepEqual(config.routes, [{ pattern: 'sodaterminal.com', custom_domain: true }])
    assert.equal(config.workers_dev, false)
    assert.equal(config.preview_urls, false)
    assert.equal(config.vars.SODA_PUBLIC_ORIGIN, 'https://sodaterminal.com')
    assert.equal(config.vars.SODA_USAGE_STATISTICS, 'enabled')
    for (const [customDomain, entry] of [
      ['preview.invalid', 'https://preview.invalid'],
      ['*.sodaterminal.com', 'https://sodaterminal.com'],
      ['sodaterminal.com', 'https://other.invalid'],
    ]) {
      await assert.rejects(
        prepare({ dist, out: join(root, 'invalid'), customDomain, origin: entry }),
        /custom_domain_requires_approved_origin/u,
      )
    }
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('enabled packaging rejects missing/local/preview origin and nonboolean flags before writing', async () => {
  const root = await mkdtemp(join(tmpdir(), 'soda-usage-origin-'))
  try {
    const dist = await fixture(root)
    for (const usageStatistics of [false, true]) {
      await assert.rejects(
        prepare({
          dist,
          out: join(root, 'retired'),
          origin: 'https://app.sodaterminal.workers.dev',
          usageStatistics,
        }),
        /public_origin_retired/u,
      )
    }
    for (const value of [
      undefined,
      'http://127.0.0.1:8787',
      'https://preview.invalid',
      `${origin}/`,
    ]) {
      await assert.rejects(
        prepare({ dist, out: join(root, 'invalid'), origin: value, usageStatistics: true }),
        /usage_statistics_requires_production_origin/u,
      )
    }
    await assert.rejects(
      prepare({ dist, out: join(root, 'invalid'), origin, usageStatistics: 'enabled' }),
      /usage_statistics_flag_invalid/u,
    )
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('CLI --usage-statistics switch is explicit and value-free', async () => {
  const root = await mkdtemp(join(tmpdir(), 'soda-usage-cli-'))
  try {
    const dist = await fixture(root)
    const out = join(root, 'enabled')
    const result = spawnSync(
      process.execPath,
      [
        fileURLToPath(new URL('./prepare.mjs', import.meta.url)),
        '--dist',
        dist,
        '--out',
        out,
        '--usage-statistics',
        '--origin',
        origin,
      ],
      { encoding: 'utf8' },
    )
    assert.equal(result.status, 0, result.stderr)
    const config = JSON.parse(await readFile(join(out, 'wrangler.json'), 'utf8'))
    assert.equal(config.vars.SODA_USAGE_STATISTICS, 'enabled')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('scan-feedback packaging configures KV binding and copies handler/contract for the sole origin', async () => {
  const validNamespace = '0123456789abcdef0123456789abcdef'
  for (const allowedOrigin of [origin]) {
    const root = await mkdtemp(join(tmpdir(), 'soda-feedback-package-'))
    try {
      const dist = await fixture(root)
      const out = join(root, 'feedback-candidate')
      await prepare({
        dist,
        out,
        origin: allowedOrigin,
        scanFeedback: true,
        scanFeedbackNamespaceId: validNamespace,
        radioNamespaceId: '9'.repeat(32),
      })
      const config = JSON.parse(await readFile(join(out, 'wrangler.json'), 'utf8'))
      assert.equal(config.d1_databases, undefined)
      assert.deepEqual(config.vars, {
        SODA_RELEASE_ID: 'statistics-package-test',
        SODA_SCAN_FEEDBACK: 'enabled',
        SODA_PUBLIC_ORIGIN: allowedOrigin,
      })
      assert.deepEqual(config.kv_namespaces, [
        {
          binding: 'SODA_SCAN_FEEDBACK_STORE',
          id: validNamespace,
        },
        { binding: 'SODA_RADIO', id: '9'.repeat(32) },
      ])
      // Observability remains disabled without usage statistics
      assert.deepEqual(config.observability, {
        enabled: false,
        logs: { enabled: false, invocation_logs: false, head_sampling_rate: 1 },
        traces: { enabled: false },
      })
      assert(config.assets.run_worker_first.includes('/_soda/*'))

      // Packaged dependencies must include edge handler, feedback handler and contract
      const edgeContent = await readFile(join(out, 'deploy/cloudflare/edge.mjs'), 'utf8')
      assert(edgeContent.includes('createScanFeedbackReceiver'))
      const feedbackContent = await readFile(
        join(out, 'deploy/cloudflare/scan-feedback.mjs'),
        'utf8',
      )
      assert(feedbackContent.includes('createScanFeedbackReceiver'))
      const installerValidator = await readFile(
        join(out, 'src/scanner/installerFeedbackPayload.mjs'),
        'utf8',
      )
      assert(installerValidator.includes('sanitizeInstallerFeedbackPayload'))
      const contractContent = await readFile(
        join(out, 'src/scanner/scanFeedback.contract.json'),
        'utf8',
      )
      const contractJson = JSON.parse(contractContent)
      assert.equal(contractJson.endpoint, '/_soda/scan-feedback')
      assert.equal(contractJson.storageBinding, 'SODA_SCAN_FEEDBACK_STORE')
      const mediaContent = await readFile(
        join(out, 'src/assets/reviewed32-media-urls.json'),
        'utf8',
      )
      assert(mediaContent.length > 0)
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  }
})

test('scan-feedback packaging rejects invalid origins, invalid namespace IDs and incomplete setups without writing', async () => {
  const root = await mkdtemp(join(tmpdir(), 'soda-feedback-invalid-'))
  const validNamespace = '0123456789abcdef0123456789abcdef'
  try {
    const dist = await fixture(root)

    // Invalid origins
    for (const badOrigin of [
      undefined,
      'http://127.0.0.1:8787',
      'https://preview.invalid',
      `${origin}/`,
    ]) {
      const out = join(root, 'bad-origin')
      await assert.rejects(
        prepare({
          dist,
          out,
          origin: badOrigin,
          scanFeedback: true,
          scanFeedbackNamespaceId: validNamespace,
        }),
        /scan_feedback_requires_allowed_origin/u,
      )
      await assert.rejects(readFile(join(out, 'wrangler.json')), { code: 'ENOENT' })
    }

    // Invalid namespace IDs
    for (const badId of [
      undefined,
      'short',
      '0123456789abcdef0123456789abcde',
      '0123456789abcdef0123456789abcdef0',
      'NOT-HEX-0123456789abcdef01234567',
    ]) {
      const out = join(root, 'bad-namespace')
      await assert.rejects(
        prepare({ dist, out, origin, scanFeedback: true, scanFeedbackNamespaceId: badId }),
        /scan_feedback_namespace_id_invalid/u,
      )
      await assert.rejects(readFile(join(out, 'wrangler.json')), { code: 'ENOENT' })
    }

    // Non-boolean scanFeedback flag
    await assert.rejects(
      prepare({
        dist,
        out: join(root, 'bad-flag'),
        origin,
        scanFeedback: 'enabled',
        scanFeedbackNamespaceId: validNamespace,
      }),
      /scan_feedback_flag_invalid/u,
    )

    // Namespace provided without scanFeedback flag
    await assert.rejects(
      prepare({
        dist,
        out: join(root, 'missing-flag'),
        origin,
        scanFeedback: false,
        scanFeedbackNamespaceId: validNamespace,
      }),
      /scan_feedback_flag_required_with_namespace_id/u,
    )
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('rejects accidental or incomplete sponsor activation before packaging', async () => {
  const args = {
    dist: 'not-used',
    out: 'not-used',
    origin,
    sponsorClaims: true,
    sponsorDatabaseId: '01234567-89ab-cdef-0123-456789abcdef',
    sponsorDatabaseName: 'soda-test',
  }
  await assert.rejects(prepare({ ...args, sponsorClaims: false }), /sponsor_claims_flag_required/)
  await assert.rejects(
    prepare({ ...args, origin: undefined }),
    /sponsor_claims_requires_production_origin/,
  )
  await assert.rejects(
    prepare({ ...args, sponsorDatabaseId: 'invalid' }),
    /sponsor_database_id_invalid/,
  )
  await assert.rejects(
    prepare({ ...args, sponsorDatabaseName: '' }),
    /sponsor_database_name_invalid/,
  )
})

test('CLI keeps scan feedback KV and optional sponsor D1 separate', async () => {
  const root = await mkdtemp(join(tmpdir(), 'soda-feedback-cli-'))
  const validNamespace = '0123456789abcdef0123456789abcdef'
  try {
    const dist = await fixture(root)
    const out = join(root, 'cli-candidate')
    const result = spawnSync(
      process.execPath,
      [
        fileURLToPath(new URL('./prepare.mjs', import.meta.url)),
        '--dist',
        dist,
        '--out',
        out,
        '--origin',
        origin,
        '--scan-feedback',
        '--scan-feedback-namespace-id',
        validNamespace,
        '--sponsor-claims',
        '--sponsor-database-id',
        '01234567-89ab-cdef-0123-456789abcdef',
        '--sponsor-database-name',
        'soda-test',
      ],
      { encoding: 'utf8' },
    )
    assert.equal(result.status, 0, result.stderr)
    const config = JSON.parse(await readFile(join(out, 'wrangler.json'), 'utf8'))
    assert.equal(config.vars.SODA_SCAN_FEEDBACK, 'enabled')
    assert.equal(config.vars.SODA_SPONSOR_CLAIMS, 'enabled')
    assert.equal(config.vars.SODA_SPONSOR_CLAIM_KEY, undefined)
    assert.equal(config.vars.SODA_SPONSOR_OPERATOR_KEY, undefined)
    assert.deepEqual(config.d1_databases, [
      {
        binding: 'SODA_SPONSOR_DB',
        database_name: 'soda-test',
        database_id: '01234567-89ab-cdef-0123-456789abcdef',
      },
    ])
    assert.deepEqual(config.kv_namespaces, [
      {
        binding: 'SODA_SCAN_FEEDBACK_STORE',
        id: validNamespace,
      },
    ])
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('binds a reused browser bundle to the current source, flavor and inventory', () => {
  const source = {
    sourceCommit: 'd'.repeat(40),
    sourceManifestSha256: 'e'.repeat(64),
    sourceReleaseId: 'soda-open-0123456789abcdef',
  }
  const report = {
    releaseId: 'soda-open-0123456789abcdef-usage',
    inventorySha256: 'f'.repeat(64),
    fileCount: 100,
  }
  const receipt = { schema: 'soda.browser-build/v1', ...source, ...report }
  assert.doesNotThrow(() => assertBrowserBuildReceipt(receipt, report, source, true))
  assert.throws(
    () =>
      assertBrowserBuildReceipt(
        receipt,
        { ...report, inventorySha256: '0'.repeat(64) },
        source,
        true,
      ),
    /browser_build_receipt_mismatch:inventorySha256/,
  )
  assert.throws(
    () =>
      assertBrowserBuildReceipt(receipt, report, { ...source, sourceCommit: 'c'.repeat(40) }, true),
    /browser_build_receipt_mismatch:sourceCommit/,
  )
  assert.throws(
    () => assertBrowserBuildReceipt(receipt, report, source, false),
    /browser_build_usage_mode_mismatch/,
  )
})

test('web installer, Worker release and bootstrap runtime must agree before packaging', async () => {
  const load = async (name) =>
    JSON.parse(await readFile(new URL('../../public/downloads/' + name, import.meta.url), 'utf8'))
  const installer = await load('scanner-installer-release.v1.json')
  const runtime = await load('scanner-runtime-release.v1.json')
  assertScannerDistribution(installer, runtime)
  assert.throws(
    () => assertScannerDistribution(null, runtime),
    /scanner_installer_manifest_missing/,
  )
  assert.throws(
    () => assertScannerDistribution({ ...installer, helperVersion: '9.9.9' }, runtime),
    /scanner_installer_identity_mismatch/,
  )
  for (const patch of [
    { captureVersion: 'unreviewed' },
    { sha256: 'a'.repeat(64) },
    { runtimeVersion: 'other' },
    { releaseState: 'unknown' },
    { importAccess: true },
    { extra: true },
    { arch: undefined },
  ]) {
    assert.throws(
      () => assertScannerDistribution(installer, { ...runtime, ...patch }),
      /scanner_release_template_invalid/,
    )
  }
})
