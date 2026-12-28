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
// Only split the full ranking graph. The startup tables and the worker that
// consumes them must remain usable on the very first offline visit.
export const fullIndexChunk =
  /^\/assets\/(?:worker-|ui-|_soda-catalog_)(?:team-intrinsic-index|generic-team-ranking|team-details(?:-\d+)?|team-evidence)-[A-Za-z0-9_-]+\.js$/u
const indexLoader = /^\/assets\/loadFullTeamIndexes-[A-Za-z0-9_-]+\.js$/u

function teamIndexGraph(assetPaths) {
  const candidates = assetPaths.filter((path) => fullIndexChunk.test(path))
  const pending = new Set(candidates)
  const links = new Map()
  return {
    inspect(owner, text) {
      if (owner !== '/index.html' && !owner.endsWith('.js')) return
      // Vite emits static import, re-export and module-preload references.
      // Treat any use outside the opt-in loader as an eager dependency.
      for (const path of candidates) {
        const name = path.slice('/assets/'.length)
        if (!text.includes(name)) continue
        if (indexLoader.test(owner)) {
          const imports = text.replace(/\bimport\(\s*["'`]\.\/[^"'`]+\.js["'`]\s*\)/gu, '')
          if (!imports.includes(name)) continue
        }
        if (!links.has(owner)) links.set(owner, [])
        links.get(owner).push(path)
      }
    },
    deferred() {
      // A second consumer makes a shared leaf (and its children) critical.
      const queue = [...links.keys()].filter((path) => !pending.has(path))
      for (const parent of queue)
        for (const child of links.get(parent) ?? []) if (pending.delete(child)) queue.push(child)
      return pending
    },
  }
}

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
  const indexes = teamIndexGraph(assetPaths)
  // The first page loads before the worker controls it. Its brand, guide and
  // typography must be present on the very next offline visit. Catalog artwork
  // and other decorative media remain on demand.
  const shellMedia =
    /^\/assets\/(?:soda-brand-icon\.png|soda-guide-can-[\w-]{8,}\.webp|inter-latin-[\d.]+\.woff2)$/u
  const installAssets = [
    '/index.html',
    '/favicon.svg',
    ...assetPaths.filter((path) => /\.(?:css|js|json|wasm)$/u.test(path) || shellMedia.test(path)),
  ]
  // Scan text and compute installation hashes from the same read. The largest
  // catalogs should not be decoded again for each marker or pulled into memory together.
  const entryFiles = new Set(
    [...index.matchAll(/\b(?:href|src)=["'](\/assets\/[^"']+\.(?:js|css))["']/gu)].map(
      (match) => match[1],
    ),
  )
  const entryModules = new Set(
    [...index.matchAll(/<script\b[^>]*>/giu)]
      .map(
        ([tag]) =>
          /\stype=["']module["']/iu.test(tag) &&
          tag.match(/\ssrc=["'](\/assets\/[^"']+\.js)["']/iu)?.[1],
      )
      .filter(Boolean),
  )
  // This HTML also starts the lightweight mobile reader. Only a selected
  // desktop route may import its account database and calculation client.
  if ([...entryFiles].some((path) => /^\/assets\/desktop-(?:query|shell)-/u.test(path)))
    throw new Error('desktop_module_in_shared_entry')
  const digests = new Map()
  const sizesByAsset = new Map()
  const installed = new Set(installAssets)
  const sizes = {
    htmlEntryScriptsAndStyles: { files: 0, bytes: 0 },
    offlineInstall: { files: 0, bytes: 0 },
  }
  let workerReferenced = false
  let releaseReferenced = false
  for (const path of files) {
    const asset = '/' + relative(root, path).replaceAll('\\', '/')
    const inspect = /\.(?:html|js|json)$/u.test(path)
    if (!inspect && !installed.has(asset)) continue
    const buffer = path === indexPath ? Buffer.from(index) : readFileSync(path)
    if (inspect) {
      const text = buffer.toString('utf8')
      indexes.inspect(asset, text)
      if (hasPrivateCommunityLocator(text, path))
        throw new Error('private_locator_in_community_artifact')
      if (extname(path) === '.js' && path !== serviceWorkerPath && asset !== computeWorker) {
        workerReferenced ||= text.includes(computeWorker.slice('/assets/'.length))
        if (text.includes(releaseId)) {
          if (entryModules.has(asset)) releaseReferenced = true
          // Only generated public IDs are unique enough for this negative check.
          // A short local build label can occur in arbitrary bundled text.
          else if (/^soda-open-[a-f0-9]{16}/u.test(releaseId))
            throw new Error('community_release_in_shared_module:' + asset)
        }
      }
    }
    if (installed.has(asset)) {
      digests.set(asset, createHash('sha256').update(buffer).digest('hex'))
      sizesByAsset.set(asset, buffer.length)
      if (entryFiles.has(asset)) {
        sizes.htmlEntryScriptsAndStyles.files += 1
        sizes.htmlEntryScriptsAndStyles.bytes += buffer.length
      }
    }
  }
  if (!workerReferenced) throw new Error('browser_query_worker_not_referenced')
  if (!releaseReferenced) throw new Error('community_build_release_id_missing')
  const onDemand = indexes.deferred()
  const criticalAssets = installAssets.filter((path) => !onDemand.has(path))
  sizes.offlineInstall.files = criticalAssets.length
  for (const asset of installAssets) {
    if (!onDemand.has(asset)) sizes.offlineInstall.bytes += sizesByAsset.get(asset)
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
    onDemandAssetSha256: Object.fromEntries([...onDemand].map((path) => [path, digests.get(path)])),
    criticalAssetSha256: Object.fromEntries(
      criticalAssets.map((path) => [path, digests.get(path)]),
    ),
  }
  // Browsers recheck the URL of the worker they already have, including its OLD
  // query string. Bind the new script to the same release as its verified entry.
  // This also makes the worker bytes change on every release, even for CSS-only updates.
  const template = readFileSync(serviceWorkerPath, 'utf8')
  const marker = "const releaseId = new URL(self.location.href).searchParams.get('release')"
  const pinned = `const releaseId = ${JSON.stringify(releaseId)}`
  if (!template.includes(marker)) throw new Error('community_worker_release_marker_missing')
  writeFileSync(serviceWorkerPath, template.replace(marker, pinned))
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
