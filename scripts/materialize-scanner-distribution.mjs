import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { constants } from 'node:fs'
import { copyFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import runtimeSchema from '../src/scanner/runtimeReleaseManifest.schema.json' with { type: 'json' }

const source = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'downloads')
const files = [
  'scanner-runtime-bootstrap.ps1',
  'scanner-runtime-pointer-store.ps1',
  'scanner-runtime-release.v1.json',
]
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex')
const githubRoot = 'https://github.com/Fizz-McBubble/soda-terminal-scanner/releases/download/'
const tagPrefix = 'scanner-runtime-v18.0.0-rc.'

function runtimeUrl(revision) {
  const file = 'soda-scanner-runtime-18-rc' + revision.replaceAll('.', '-') + '-win-x64.zip'
  return githubRoot + tagPrefix + revision + '/' + file
}

// Preserve exactly the previously reviewed bootstrap locations, including gaps between RCs.
export const pinnedScannerAssetUrl = runtimeUrl('6')
export const pinnedScannerAssetUrlRc7 = runtimeUrl('7')
export const pinnedScannerAssetUrlRc8 = runtimeUrl('8')
export const pinnedScannerAssetUrlRc81 = runtimeUrl('8.1')
export const pinnedScannerAssetUrlRc82 = runtimeUrl('8.2')
export const pinnedScannerAssetUrlRc83 = runtimeUrl('8.3')
export const pinnedScannerAssetUrlRc84 = runtimeUrl('8.4')
export const pinnedScannerAssetUrlRc85 = runtimeUrl('8.5')
export const pinnedScannerAssetUrlRc86 = runtimeUrl('8.6')
export const pinnedScannerAssetUrlRc87 = runtimeUrl('8.7')
export const pinnedScannerAssetUrlRc88 = runtimeUrl('8.8')
export const pinnedScannerAssetUrlRc89 = runtimeUrl('8.9-local.20261011')
export const pinnedScannerAssetUrlRc810 = runtimeUrl('8.10-local.20261011')
export const pinnedScannerAssetUrlRc811 = runtimeUrl('8.11-local.20261011')
export const pinnedScannerAssetUrlRc812 = runtimeUrl('8.12-local.20261011')
export const pinnedScannerAssetUrlRc813 = runtimeUrl('8.13-local.20261011')
export const pinnedScannerAssetUrlRc814 = runtimeUrl('8.14-local.20261011')
export const pinnedScannerAssetUrlRc815 = runtimeUrl('8.15-local.20261015')
export const pinnedScannerAssetUrlRc816 = runtimeUrl('8.16-local.20261016')
export const pinnedScannerAssetUrlRc817 = runtimeUrl('8.17-local.20261017')
export const pinnedScannerAssetUrlRc818 = runtimeUrl('8.18-local.20261019')
export const pinnedScannerAssetUrlRc819 = runtimeUrl('8.19-local.20261021')
export const pinnedScannerAssetUrlRc825 = runtimeUrl('8.25-local.20261027')
export const pinnedScannerAssetUrlRc826 = runtimeUrl('8.26-local.20261027')
const locations = new Set([
  pinnedScannerAssetUrl,
  pinnedScannerAssetUrlRc7,
  pinnedScannerAssetUrlRc8,
  pinnedScannerAssetUrlRc81,
  pinnedScannerAssetUrlRc82,
  pinnedScannerAssetUrlRc83,
  pinnedScannerAssetUrlRc84,
  pinnedScannerAssetUrlRc85,
  pinnedScannerAssetUrlRc86,
  pinnedScannerAssetUrlRc87,
  pinnedScannerAssetUrlRc88,
  pinnedScannerAssetUrlRc89,
  pinnedScannerAssetUrlRc810,
  pinnedScannerAssetUrlRc811,
  pinnedScannerAssetUrlRc812,
  pinnedScannerAssetUrlRc813,
  pinnedScannerAssetUrlRc814,
  pinnedScannerAssetUrlRc815,
  pinnedScannerAssetUrlRc816,
  pinnedScannerAssetUrlRc817,
  pinnedScannerAssetUrlRc818,
  pinnedScannerAssetUrlRc819,
  pinnedScannerAssetUrlRc825,
  pinnedScannerAssetUrlRc826,
  runtimeUrl('8.27-local.20261128'),
  runtimeUrl('8.28-local.20261202'),
  runtimeUrl('8.29-local.20261211'),
  runtimeUrl('8.30-local.20261213'),
  runtimeUrl('8.31-local.20261213'),
  runtimeUrl('8.32-local.20261215'),
  runtimeUrl('8.36-local.20261219'),
  runtimeUrl('8.40-local.20261220'),
  runtimeUrl('8.41-local.20261221'),
  runtimeUrl('8.42-local.20261221'),
  runtimeUrl('8.43-local.20261221'),
  runtimeUrl('8.44-local.20261222'),
  runtimeUrl('8.45-local.20261223'),
])

// New releases come only from the reviewed schema. Never derive trust from an input manifest.
const current = runtimeSchema.properties
const revision = current.releaseTag.const.slice(tagPrefix.length)
if (
  !/^8\.\d+-local\.\d{8}$/u.test(revision) ||
  current.releaseTag.const !== tagPrefix + revision ||
  current.assetUrl.const !== runtimeUrl(revision) ||
  current.assetUrl.const !==
    githubRoot + current.releaseTag.const + '/' + current.assetName.const ||
  current.runtimeVersion.const !==
    'soda-scanner-zzz-next-ppocrv6-18-rc' + revision.replaceAll('.', '-')
)
  throw new Error('scanner_runtime_schema_identity_invalid')
locations.add(current.assetUrl.const)

export function scannerAssetLocation(manifest) {
  if (typeof manifest?.assetName !== 'string' || !/^[A-Za-z0-9._-]+\.zip$/.test(manifest.assetName))
    throw new Error('scanner_release_asset_invalid')
  if (manifest.assetUrl === '/downloads/' + manifest.assetName) return 'same-origin'
  if (
    typeof manifest.releaseTag === 'string' &&
    locations.has(manifest.assetUrl) &&
    manifest.assetUrl === githubRoot + manifest.releaseTag + '/' + manifest.assetName
  )
    return 'github-release'
  throw new Error('scanner_release_asset_invalid')
}

/** Historical locations remain readable, but only the reviewed runtime can ship. */
export function assertScannerRuntimeManifest(manifest) {
  if (
    !manifest ||
    Object.keys(manifest).length !== runtimeSchema.required.length ||
    !runtimeSchema.required.every((key) => {
      if (!Object.hasOwn(manifest, key)) return false
      const rule = current[key]
      return Object.hasOwn(rule, 'const')
        ? manifest[key] === rule.const
        : rule.enum.includes(manifest[key])
    })
  )
    throw new Error('scanner_release_template_invalid')
}

async function sha256File(path) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(path)) hash.update(chunk)
  return hash.digest('hex')
}

export function validatePublicOrigin(value) {
  if (typeof value !== 'string') throw new Error('scanner_public_origin_required')
  let url
  try {
    url = new URL(value)
  } catch {
    throw new Error('scanner_public_origin_invalid')
  }
  if (
    url.protocol !== 'https:' ||
    url.port ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash ||
    url.origin !== value
  )
    throw new Error('scanner_public_origin_invalid')
  return value
}

export async function materializeScannerDistribution({
  origin,
  output,
  templateRoot = source,
  assetPath,
}) {
  validatePublicOrigin(origin)
  if (!output) throw new Error('scanner_output_required')
  const destination = resolve(output)
  const input = resolve(templateRoot)
  if (destination === input || destination.startsWith(`${input}${sep}`))
    throw new Error('scanner_output_must_not_replace_template')
  const [template, ...payloads] = await Promise.all([
    readFile(join(templateRoot, 'Soda-Scanner-Bootstrap.cmd'), 'utf8'),
    ...files.map((name) => readFile(join(templateRoot, name))),
  ])
  const manifest = JSON.parse(payloads[2].toString('utf8'))
  let assetLocation
  try {
    assetLocation = scannerAssetLocation(manifest)
    if (assetLocation === 'github-release') assertScannerRuntimeManifest(manifest)
  } catch {
    throw new Error('scanner_release_template_invalid')
  }
  if (
    !['not_published', 'published'].includes(manifest.releaseState) ||
    !Number.isSafeInteger(manifest.size) ||
    manifest.size <= 0 ||
    !/^[a-f0-9]{64}$/.test(manifest.sha256) ||
    manifest.accountWriteEnabled !== false ||
    manifest.importAccess !== false
  )
    throw new Error('scanner_release_template_invalid')
  let archiveSource
  if (assetPath) {
    if (assetLocation !== 'same-origin')
      throw new Error('scanner_external_archive_must_not_be_bundled')
    archiveSource = resolve(assetPath)
    if (basename(archiveSource) !== manifest.assetName)
      throw new Error('scanner_runtime_archive_name_mismatch')
    const archiveInfo = await stat(archiveSource)
    if (
      !archiveInfo.isFile() ||
      archiveInfo.size !== manifest.size ||
      (await sha256File(archiveSource)) !== manifest.sha256
    )
      throw new Error('scanner_runtime_archive_mismatch')
  }
  // Embed exact, reviewed URLs, never data supplied by the template's manifest.
  const script = payloads[0].toString('utf8')
  const marker = "'__SODA_RUNTIME_URLS__'"
  if (script.split(marker).length !== 2) throw new Error('scanner_runtime_urls_template_invalid')
  const newline = script.includes('\r\n') ? '\r\n' : '\n'
  const pins = Array.from(locations, (url) => "'" + url + "'").join(',' + newline + '    ')
  payloads[0] = Buffer.from(script.replace(marker, pins), 'utf8')
  const values = new Map([
    ['__SODA_PUBLIC_ORIGIN__', origin],
    ['__SODA_BOOTSTRAP_SHA256__', sha256(payloads[0])],
    ['__SODA_POINTER_SHA256__', sha256(payloads[1])],
    ['__SODA_MANIFEST_SHA256__', sha256(payloads[2])],
  ])
  let command = template
  for (const [token, value] of values) {
    if (!command.includes(token)) throw new Error(`scanner_template_token_missing:${token}`)
    command = command.replaceAll(token, value)
  }
  if (/__SODA_[A-Z0-9_]+__/.test(command)) throw new Error('scanner_template_token_unresolved')
  const commandBytes = Buffer.from(`${command.trimEnd().replaceAll(/\r?\n/g, '\r\n')}\r\n`, 'utf8')
  const archiveTarget = archiveSource ? join(destination, manifest.assetName) : null
  if (archiveSource === archiveTarget) throw new Error('scanner_runtime_archive_source_is_target')
  await mkdir(destination, { recursive: true })
  await Promise.all(files.map((name, index) => writeFile(join(destination, name), payloads[index])))
  await writeFile(join(destination, 'Soda-Scanner-Bootstrap.cmd'), commandBytes)
  if (archiveSource) {
    await copyFile(archiveSource, archiveTarget, constants.COPYFILE_EXCL)
    if (
      (await stat(archiveTarget)).size !== manifest.size ||
      (await sha256File(archiveTarget)) !== manifest.sha256
    )
      throw new Error('scanner_runtime_archive_copy_mismatch')
  }
  return {
    origin,
    releaseState: manifest.releaseState,
    commandSha256: sha256(commandBytes),
    commandSize: commandBytes.length,
    bootstrapSha256: sha256(payloads[0]),
    pointerSha256: sha256(payloads[1]),
    manifestSha256: sha256(payloads[2]),
    assetName: archiveSource ? manifest.assetName : null,
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const value = (key) => args[args.indexOf(key) + 1]
  if (args.length !== 4 || !args.includes('--origin') || !args.includes('--output'))
    throw new Error('usage: --origin https://domain.example --output <dist/downloads>')
  console.log(
    JSON.stringify(
      await materializeScannerDistribution({
        origin: value('--origin'),
        output: value('--output'),
        assetPath: process.env.SODA_SCANNER_ASSET_PATH,
      }),
    ),
  )
}
