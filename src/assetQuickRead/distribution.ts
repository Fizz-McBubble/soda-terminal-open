import manifest from './releaseManifest.json'
export type AssetQuickReadRelease = {
  available: boolean
  version: string
  bridgeVersion?: string
  fileName: string
  releaseTag: string
  repo: string
  downloadUrl: string
  size: number | null
  sha256: string | null
}
export const assetQuickReadRelease: AssetQuickReadRelease = manifest
const protocolByInstaller = new Map([
  ['1.2.0', '3.2'],
  ['1.2.1', '3.3'],
  ['1.2.3', '3.3'],
  ['1.2.4', '3.4'],
  ['1.2.5', '3.4'],
  ['1.2.6', '3.4'],
  ['1.2.7', '3.4'],
  ['1.2.8', '3.4'],
  ['1.2.9', '3.4'],
  ['1.3.0', '3.4'],
  ['1.3.1', '3.4'],
  ['1.3.2', '3.4'],
  ['1.3.3', '3.4'],
])
export const assetQuickReadReleaseProtocol = protocolByInstaller.get(assetQuickReadRelease.version)

export function assetQuickReadSupportsGameVersion(gameVersion: string): boolean {
  return assetQuickReadReleaseProtocol === gameVersion
}

export function assetQuickReadDownloadAvailable(
  release: AssetQuickReadRelease = assetQuickReadRelease,
) {
  return (
    release.available &&
    ((release.version === '1.0.0' &&
      release.fileName === 'Soda-Asset-Quick-Read-Setup-1.0.0.exe') ||
      (/^\d{1,3}\.\d{1,3}\.\d{1,3}$/u.test(release.version) &&
        release.fileName === `SodaTerminal-AssetReader-Setup-${release.version}.exe`)) &&
    release.releaseTag === `v${release.version}` &&
    release.repo === 'Fizz-McBubble/soda-terminal-asset-quick-read' &&
    release.downloadUrl === '/downloads/Soda-Asset-Quick-Read-Setup.exe' &&
    Number.isSafeInteger(release.size) &&
    (release.size ?? 0) >= 2 &&
    /^[a-fA-F0-9]{64}$/.test(release.sha256 ?? '')
  )
}
