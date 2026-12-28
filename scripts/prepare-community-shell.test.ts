// @vitest-environment node
import { createHash } from 'node:crypto'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative, resolve, sep } from 'node:path'
import { expect, it, vi } from 'vitest'
import { prepareCommunityShell } from './prepare-community-shell.mjs'

vi.mock('../deploy/auditPublicMediaClearance.mjs', () => ({
  auditPublicMediaClearance: vi.fn(),
}))

it('binds every critical offline asset to the exact emitted bytes', () => {
  const root = mkdtempSync(join(tmpdir(), 'soda-shell-hash-test-'))
  const generated = relative(resolve(tmpdir()), resolve(root))
  if (!generated || generated.startsWith(`..${sep}`) || generated === '..')
    throw new Error('unexpected_test_directory')
  try {
    mkdirSync(join(root, 'assets'))
    const releaseId = 'soda-hash-test-release'
    const worker = 'browserCalculationQuery.worker-test1234.js'
    const files: Record<string, string> = {
      'index.html':
        '<meta name="soda-bundle-entry" content="browser-compute" /><meta name="soda-compute-mode" content="browser" /><script type="module" src="/assets/entry-test.js"></script><link rel="stylesheet" href="/assets/entry-test.css">',
      'favicon.svg': '<svg />',
      'service-worker.js': readFileSync(resolve('public/service-worker.js'), 'utf8'),
      [`assets/${worker}`]: '/* worker */',
      'assets/entry-test.js': `export const release = '${releaseId}'; export const worker = '${worker}';`,
      'assets/entry-test.css': 'body { color: red; }',
      'assets/runtime-test.json': '{"ready":true}',
      'assets/loadFullTeamIndexes-test1234.js':
        'import(`./_soda-catalog_team-intrinsic-index-test1234.js`)',
      'assets/_soda-catalog_team-intrinsic-index-test1234.js':
        'export {default} from "./worker-team-intrinsic-index-test1234.js"',
      'assets/worker-team-intrinsic-index-test1234.js':
        'import "./worker-team-details-test1234.js"',
      'assets/worker-team-details-test1234.js': 'import "./worker-team-details-0-test1234.js"',
      'assets/worker-team-details-0-test1234.js': 'export default "fragment"',
      'assets/startup-test1234.js': 'import "./worker-generic-team-ranking-test1234.js"',
      'assets/worker-generic-team-ranking-test1234.js':
        'import "./worker-team-evidence-test1234.js"',
      'assets/worker-team-evidence-test1234.js': 'export default 42',
      'assets/soda-brand-icon.png': 'mark',
      'assets/soda-guide-can-hQfKD8da.webp': 'guide',
      'assets/inter-latin-5.3.2.woff2': 'font',
      'assets/decorative-test.png': 'decorative bytes',
    }
    for (const [path, value] of Object.entries(files)) writeFileSync(join(root, path), value)
    let sizes: unknown
    const manifest = prepareCommunityShell({
      dist: root,
      releaseId,
      onSizes: (value: unknown) => {
        sizes = value
      },
    })
    const script = readFileSync(join(root, 'service-worker.js'), 'utf8')
    expect(script).toContain(`const releaseId = ${JSON.stringify(releaseId)}`)
    expect(script).not.toContain("new URL(self.location.href).searchParams.get('release')")
    expect(sizes).toEqual({
      htmlEntryScriptsAndStyles: {
        files: 2,
        bytes: Buffer.byteLength(files['assets/entry-test.js'] + files['assets/entry-test.css']),
      },
      offlineInstall: {
        files: manifest.criticalAssets.length,
        bytes: manifest.criticalAssets.reduce(
          (total: number, path: string) => total + Buffer.byteLength(files[path.slice(1)]),
          0,
        ),
      },
    })
    expect(Object.keys(manifest.criticalAssetSha256)).toEqual(manifest.criticalAssets)
    expect(manifest.criticalAssets).toContain(`/assets/${worker}`)
    expect(manifest.criticalAssets).toContain('/assets/entry-test.css')
    expect(manifest.criticalAssets).toContain('/assets/runtime-test.json')
    expect(manifest.criticalAssets).toContain('/assets/soda-brand-icon.png')
    expect(manifest.criticalAssets).toContain('/assets/soda-guide-can-hQfKD8da.webp')
    expect(manifest.criticalAssets).toContain('/assets/inter-latin-5.3.2.woff2')
    expect(manifest.criticalAssetSha256['/assets/decorative-test.png']).toBeUndefined()
    const full = '/assets/worker-team-intrinsic-index-test1234.js'
    expect(manifest.assets).toContain(full)
    expect(manifest.criticalAssets).not.toContain(full)
    expect(manifest.onDemandAssetSha256[full]).toBe(
      createHash('sha256').update(files[full.slice(1)]!).digest('hex'),
    )
    for (const file of [
      '_soda-catalog_team-intrinsic-index-test1234.js',
      'worker-team-details-test1234.js',
      'worker-team-details-0-test1234.js',
    ]) {
      expect(manifest.criticalAssets).not.toContain('/assets/' + file)
      expect(manifest.onDemandAssetSha256['/assets/' + file]).toBe(
        createHash('sha256')
          .update(files['assets/' + file]!)
          .digest('hex'),
      )
    }
    expect(manifest.criticalAssets).toContain('/assets/worker-generic-team-ranking-test1234.js')
    expect(manifest.criticalAssets).toContain('/assets/worker-team-evidence-test1234.js')
    for (const asset of manifest.criticalAssets)
      expect(manifest.criticalAssetSha256[asset]).toBe(
        createHash('sha256')
          .update(readFileSync(join(root, asset.slice(1))))
          .digest('hex'),
      )
    expect(JSON.parse(readFileSync(join(root, 'offline-shell-manifest.json'), 'utf8'))).toEqual(
      manifest,
    )
    // A modulepreload is shared by many pages and must not carry the tab's
    // release ID, even if the actual module entry is also correct.
    const marker = 'soda-open-0123456789abcdef-usage'
    const shared = 'assets/startup-test1234.js'
    writeFileSync(
      join(root, 'index.html'),
      files['index.html'] + '<link rel="modulepreload" href="/' + shared + '">',
    )
    writeFileSync(join(root, shared), files[shared] + '; export const id = "' + releaseId + '"')
    writeFileSync(
      join(root, 'assets/entry-test.js'),
      files['assets/entry-test.js'].replace(releaseId, marker),
    )
    expect(() => prepareCommunityShell({ dist: root, releaseId })).toThrow(
      'community_build_release_id_missing',
    )
    writeFileSync(join(root, shared), files[shared] + '; export const id = "' + marker + '"')
    expect(() => prepareCommunityShell({ dist: root, releaseId: marker })).toThrow(
      'community_release_in_shared_module:/' + shared,
    )
    writeFileSync(join(root, shared), files[shared])
    writeFileSync(join(root, 'assets/entry-test.js'), files['assets/entry-test.js'])
    for (const group of ['desktop-query', 'desktop-shell']) {
      writeFileSync(
        join(root, 'index.html'),
        files['index.html'] + '<link rel="modulepreload" href="/assets/' + group + '-test.js">',
      )
      expect(() => prepareCommunityShell({ dist: root, releaseId })).toThrow(
        'desktop_module_in_shared_entry',
      )
    }
  } finally {
    rmSync(root, { recursive: true })
  }
})
