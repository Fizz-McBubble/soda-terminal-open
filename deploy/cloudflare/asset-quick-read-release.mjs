import release from '../../src/assetQuickRead/releaseManifest.json' with { type: 'json' }

const pinnedReleases = [
  {
    version: '1.2.0',
    bridgeVersion: '1.1.0',
    releaseTag: 'v1.2.0',
    fileName: 'SodaTerminal-AssetReader-Setup-1.2.0.exe',
    size: 100172302,
    sha256: '7ac9c27ba9ad47c72fba214ec8f4209d9803a13d5b8372b579c4bad96c55f435',
  },
  {
    version: '1.2.1',
    bridgeVersion: '1.1.1',
    releaseTag: 'v1.2.1',
    fileName: 'SodaTerminal-AssetReader-Setup-1.2.1.exe',
    size: 100259344,
    sha256: '9e4c878f5edb1b96b14e05eb9b1f3a1429718bb3babbf8a7ab83533e4e4e12fd',
  },
  {
    version: '1.2.3',
    bridgeVersion: '1.1.1',
    releaseTag: 'v1.2.3',
    fileName: 'SodaTerminal-AssetReader-Setup-1.2.3.exe',
    size: 100218971,
    sha256: '59bbf7d3b6aad858ebd1a72c0f09c6e5074aa8f267de8cec99fed4a13ca3709b',
  },
  {
    version: '1.2.4',
    bridgeVersion: '1.1.2',
    releaseTag: 'v1.2.4',
    fileName: 'SodaTerminal-AssetReader-Setup-1.2.4.exe',
    size: 100229667,
    sha256: 'cc45ae6e03d142121c4c6c6499071eae792e3eff7bb4fa4f906baca1414bca71',
  },
  {
    version: '1.2.5',
    bridgeVersion: '1.1.2',
    releaseTag: 'v1.2.5',
    fileName: 'SodaTerminal-AssetReader-Setup-1.2.5.exe',
    size: 100212433,
    sha256: '9cd31e4b4114ec980923a83858518ed5ebb0c779d9f5dc052d9d9de7fffd5bfd',
  },
  {
    version: '1.2.7',
    bridgeVersion: '1.1.3',
    releaseTag: 'v1.2.7',
    fileName: 'SodaTerminal-AssetReader-Setup-1.2.7.exe',
    size: 100437439,
    sha256: '7c47b6568c325db7ce2d845cdc7e649ea32d61a1138b6801ed8e4583f96b55f3',
  },
  {
    version: '1.2.8',
    bridgeVersion: '1.1.3',
    releaseTag: 'v1.2.8',
    fileName: 'SodaTerminal-AssetReader-Setup-1.2.8.exe',
    size: 100437703,
    sha256: '432ca4c823633048e97b6eda6a8900d32f289430df74c0bdf90f5899d235fe58',
  },
  {
    version: '1.2.9',
    bridgeVersion: '1.1.3',
    releaseTag: 'v1.2.9',
    fileName: 'SodaTerminal-AssetReader-Setup-1.2.9.exe',
    size: 100321456,
    sha256: '440fd3cf4e2388fc150c432d11e64f0e1e683c7778b64bbc399ee95218aa2c04',
  },
  {
    version: '1.3.0',
    bridgeVersion: '1.1.4',
    releaseTag: 'v1.3.0',
    fileName: 'SodaTerminal-AssetReader-Setup-1.3.0.exe',
    size: 100401240,
    sha256: '9c5f7eaa5f754558db247ae898ea4fdea5baf2cea2864d78a3fa8e7029994e7a',
  },
  {
    version: '1.3.1',
    bridgeVersion: '1.1.5',
    releaseTag: 'v1.3.1',
    fileName: 'SodaTerminal-AssetReader-Setup-1.3.1.exe',
    size: 100473550,
    sha256: '80a47a80c7674cc949858e9ed03b80b22eae8ebf7813c0d9dc2a543b1e2261cf',
  },
  {
    version: '1.3.2',
    bridgeVersion: '1.1.6',
    releaseTag: 'v1.3.2',
    fileName: 'SodaTerminal-AssetReader-Setup-1.3.2.exe',
    size: 100482472,
    sha256: 'd8128a9fff4c8b32e0759dbf0ec5f5bb732b2362f399730590c7757f0a407cdc',
  },
  {
    version: '1.3.3',
    bridgeVersion: '1.1.7',
    releaseTag: 'v1.3.3',
    fileName: 'SodaTerminal-AssetReader-Setup-1.3.3.exe',
    size: 100550724,
    sha256: 'a03ef9eda7bab215a805a233c0c8f450632e87038592f32062ca4a7323b50f40',
  },
]

export const assetQuickReadInstallerPath = '/downloads/Soda-Asset-Quick-Read-Setup.exe'
export const assetQuickReadInstallerRelease = release
/** Accept only complete reviewed identities; the manifest still selects the active release. */
export function validAssetQuickReadRelease(manifest = release) {
  return (
    manifest?.available === true &&
    manifest.repo === 'Fizz-McBubble/soda-terminal-asset-quick-read' &&
    manifest.downloadUrl === assetQuickReadInstallerPath &&
    pinnedReleases.some(
      (pin) =>
        manifest.version === pin.version &&
        manifest.bridgeVersion === pin.bridgeVersion &&
        manifest.releaseTag === pin.releaseTag &&
        manifest.fileName === pin.fileName &&
        manifest.size === pin.size &&
        manifest.sha256 === pin.sha256,
    )
  )
}

export function resolveAssetQuickReadInstallerUrl(manifest = release) {
  if (!validAssetQuickReadRelease(manifest)) return null
  return `https://github.com/${manifest.repo}/releases/download/${manifest.releaseTag}/${manifest.fileName}`
}

export const assetQuickReadInstallerUrl = resolveAssetQuickReadInstallerUrl()
