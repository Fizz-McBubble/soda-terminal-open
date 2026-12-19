import index from './agent-card-previews.json'
import type { VisualAsset } from './visualAssetSchemas'

const hashes: Readonly<Record<string, string>> = index.hashes
const cards = new WeakMap<VisualAsset, VisualAsset>()

// The original hash pins each crop even when an agent's artwork changes.
export function agentCardPreview(asset: VisualAsset): VisualAsset | null {
  const hash = hashes[asset.contentHash]
  if (
    !hash ||
    asset.variant !== 'full_body' ||
    asset.entityType !== 'agent' ||
    asset.sourceType !== 'official' ||
    asset.status !== 'verified' ||
    asset.cachePolicy !== 'explicit-personal-cache' ||
    asset.distribution ||
    !asset.remoteUrl?.startsWith('https://fastcdn.hoyoverse.com/content-v2/nap/') ||
    asset.remoteUrl.includes('?')
  )
    return null
  let preview = cards.get(asset)
  if (!preview) {
    preview = { ...asset, remoteUrl: asset.remoteUrl + index.variant, contentHash: hash }
    cards.set(asset, preview)
  }
  return preview
}
