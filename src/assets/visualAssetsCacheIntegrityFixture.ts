import { vi } from 'vitest'
import {
  visualAssetManifest,
  type VisualAsset,
  type VisualAssetCacheRuntime,
  type VisualAssetManifest,
  type VisualAssetPackState,
} from './visualAssets'

export const assets = visualAssetManifest.assets.filter(
  (asset): asset is VisualAsset & { remoteUrl: string } =>
    asset.status === 'verified' &&
    asset.cachePolicy === 'explicit-personal-cache' &&
    Boolean(asset.remoteUrl),
)

export function manifestFor(selected: VisualAsset[]): VisualAssetManifest {
  return { ...visualAssetManifest, assets: selected }
}

export function initialState(): VisualAssetPackState {
  return {
    activeCache: 'stable-cache',
    previousCache: null,
    installedAt: null,
    packVersion: visualAssetManifest.packVersion,
    catalogProfile: null,
    wEngineCache: null,
    previousWEngineCache: null,
    wEngineInstalledAt: null,
    wEnginePackVersion: null,
    activeCaches: { [assets[0].entityType]: 'stable-cache' },
    previousCaches: {},
  }
}

export function automaticRuntime() {
  const contents = new Map<string, Map<string, Response>>()
  let state = initialState()
  const deleteCache = vi.fn(async (name: string) => contents.delete(name))
  const runtime: VisualAssetCacheRuntime = {
    cacheStorage: {
      open: async (name) => {
        const entries = contents.get(name) ?? new Map<string, Response>()
        contents.set(name, entries)
        return {
          match: async (key: RequestInfo | URL) => entries.get(String(key))?.clone(),
          put: async (key: RequestInfo | URL, response: Response) => {
            entries.set(String(key), response.clone())
          },
        } as unknown as Cache
      },
      delete: deleteCache,
    },
    fetcher: vi.fn() as unknown as typeof fetch,
    getState: () => state,
    setState: (next) => {
      state = next
    },
    digest: async (bytes) => new TextDecoder().decode(bytes),
    now: () => '2026-10-13T08:00:00.000Z',
  }
  return { runtime, contents, deleteCache }
}
