#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { extname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { auditPublicMediaClearance } from '../deploy/auditPublicMediaClearance.mjs'
import { hasPrivateCommunityLocator } from '../build/communitySourceProjection.mjs'

const appRoot = resolve(fileURLToPath(new URL('..', import.meta.url)))
const allowedAsset =
  /^\/assets\/[A-Za-z0-9._~/-]+\.(?:avif|css|gif|jpe?g|js|json|png|svg|wasm|webp|woff2?)$/u
const onDemandTeamIndex =
  /^\/assets\/(?:worker|ui)-(?:team-intrinsic-index|generic-team-ranking)-[A-Za-z0-9_-]+\.js$/u

function filesUnder(root) {
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = join(root, entry.name)
    return entry.isDirectory() ? filesUnder(path) : entry.isFile() ? [path] : []
  })
}

export function prepareCommunityShell({ dist, releaseId, onSizes = undefined }) {
  if (!/^[A-Za-z0-9._-]{8,80}$/u.test(releaseId ?? '')) throw new Error('invalid_release_id')
  const root = resolve(dist)
  const indexPath = join(root, 'index.html')
  const serviceWorkerPath = join(root, 'service-worker.js')
  if (!existsSync(indexPath) || !existsSync(serviceWorkerPath))
    throw new Error('incomplete_community_artifact')
  const index = readFileSync(indexPath, 'utf8')
  if (
    !index.includes('<meta name="soda-bundle-entry" content="browser-compute" />') ||
    !index.includes('<meta name="soda-compute-mode" content="browser" />')
  )
    throw new Error('community_entry_not_selected')
  const files = filesUnder(root)
  if (files.some((path) => extname(path).toLowerCase() === '.map'))
    throw new Error('source_map_in_community_artifact')
  const assetPaths = files
    .filter((path) => relative(root, path).replaceAll('\\', '/').startsWith('assets/'))
    .map((path) => `/${relative(root, path).replaceAll('\\', '/')}`)
    .sort()
  if (!assetPaths.length || assetPaths.some((path) => !allowedAsset.test(path)))
    throw new Error('community_asset_path_invalid')
  const workers = assetPaths.filter((path) =>
    /^\/assets\/browserCalculationQuery\.worker-[A-Za-z0-9_-]+\.js$/u.test(path),
  )
  if (workers.length !== 1) throw new Error('browser_query_worker_missing_or_ambiguous')
  const computeWorker = workers[0]
  // Install only succeeds once every execution chunk and stylesheet is cached. Decorative images
  // warm in the background; a completed install can already start a fresh calculation offline.
  const onDemandAssets = assetPaths.filter((path) => onDemandTeamIndex.test(path))
  const onDemand = new Set(onDemandAssets)
  const criticalAssets = [
    '/index.html',
    '/favicon.svg',
    ...assetPaths.filter(
      (path) => /\.(?:css|js|json|wasm)$/u.test(path) && !onDemandTeamIndex.test(path),
    ),
  ]
  // Scan text and compute installation hashes from the same read. The largest
  // catalogs should not be decoded again for each marker or pulled into memory together.
  const entryFiles = new Set(
    [...index.matchAll(/\b(?:href|src)=["'](\/assets\/[^"']+\.(?:js|css))["']/gu)].map(
      (match) => match[1],
    ),
  )
  const digests = new Map()
  const critical = new Set(criticalAssets)
  const sizes = {
    htmlEntryScriptsAndStyles: { files: 0, bytes: 0 },
    offlineInstall: { files: criticalAssets.length, bytes: 0 },
  }
  let workerReferenced = false
  let releaseReferenced = false
  for (const path of files) {
    const asset = '/' + relative(root, path).replaceAll('\\', '/')
    const inspect = /\.(?:html|js|json)$/u.test(path)
    if (!inspect && !critical.has(asset)) continue
    const buffer = path === indexPath ? Buffer.from(index) : readFileSync(path)
    if (inspect) {
      const text = buffer.toString('utf8')
      if (hasPrivateCommunityLocator(text, path))
        throw new Error('private_locator_in_community_artifact')
      if (extname(path) === '.js' && path !== serviceWorkerPath && asset !== computeWorker) {
        workerReferenced ||= text.includes(computeWorker.slice('/assets/'.length))
        releaseReferenced ||= text.includes(releaseId)
      }
    }
    if (critical.has(asset) || onDemand.has(asset))
      digests.set(asset, createHash('sha256').update(buffer).digest('hex'))
    if (critical.has(asset)) {
      sizes.offlineInstall.bytes += buffer.length
      if (entryFiles.has(asset)) {
        sizes.htmlEntryScriptsAndStyles.files += 1
        sizes.htmlEntryScriptsAndStyles.bytes += buffer.length
      }
    }
  }
  if (!workerReferenced) throw new Error('browser_query_worker_not_referenced')
  if (!releaseReferenced) throw new Error('community_build_release_id_missing')
  for (const asset of criticalAssets) {
    if (!digests.has(asset)) throw new Error('offline_asset_missing:' + asset)
  }
  auditPublicMediaClearance(root, undefined, { inventoryMode: 'bundled_subset' })
  const manifest = {
    releaseId,
    publicCoreSeparated: false,
    browserCompute: true,
    computeWorker,
    assets: ['/index.html', '/favicon.svg', ...assetPaths],
    criticalAssets,
    onDemandAssetSha256: Object.fromEntries(
      onDemandAssets.map((path) => [path, digests.get(path)]),
    ),
    criticalAssetSha256: Object.fromEntries(
      criticalAssets.map((path) => [path, digests.get(path)]),
    ),
  }
  writeFileSync(join(root, 'offline-shell-manifest.json'), `${JSON.stringify(manifest)}\n`, {
    flag: 'wx',
  })
  onSizes?.(sizes)
  return manifest
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , dist, releaseId] = process.argv
  try {
    const manifest = prepareCommunityShell({ dist, releaseId })
    process.stdout.write(
      `community shell prepared: ${manifest.releaseId}, ${manifest.assets.length} assets\n`,
    )
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    process.exitCode = 1
  }
}
