import { describe, expect, it } from 'vitest'
import {
  directMirrorDescription,
  directMirrorLabel,
  selectVerifiedDirectMirror,
  type DirectMirrorCatalogEntry,
} from './installerDirectMirrors'

const sha = 'e456911dd3717ab4f12ec4ebcf5a132a1565db3334e16b64efb2c8d37be024ce'

describe('installerDirectMirrors', () => {
  it('returns null when release has no verified sources or mismatches size/sha256', () => {
    const emptyCatalog: DirectMirrorCatalogEntry[] = [
      { version: '1.3.9', size: 151823915, sha256: sha, sources: [] },
    ]
    expect(selectVerifiedDirectMirror({ size: 151823915, sha256: sha }, emptyCatalog)).toBeNull()
    expect(selectVerifiedDirectMirror({ size: 100, sha256: sha }, emptyCatalog)).toBeNull()
    expect(selectVerifiedDirectMirror({ size: 151823915, sha256: '0'.repeat(64) }, emptyCatalog)).toBeNull()
  })

  it('prefers verified CNB mirror over AtomGit and rejects unapproved origins or query strings', () => {
    const catalog: DirectMirrorCatalogEntry[] = [
      {
        version: '1.3.9',
        size: 151823915,
        sha256: sha,
        sources: [
          {
            provider: 'cnb',
            url: 'https://evil.invalid/soda-terminal/Soda-Scanner-Setup.exe',
          },
          {
            provider: 'cnb',
            url: 'https://cnb.cool/soda-terminal/tool-downloads/-/releases/download/scanner-installer-v1.3.9/Soda-Scanner-Setup.exe?token=1',
          },
          {
            provider: 'atomgit',
            url: 'https://atomgit.com/soda-terminal/tool-downloads/releases/download/scanner-installer-v1.3.9/Soda-Scanner-Setup.exe',
          },
          {
            provider: 'cnb',
            url: 'https://cnb.cool/soda-terminal/tool-downloads/-/releases/download/scanner-installer-v1.3.9/Soda-Scanner-Setup.exe',
          },
        ],
      },
    ]
    const picked = selectVerifiedDirectMirror({ size: 151823915, sha256: sha.toUpperCase() }, catalog)
    expect(picked).toEqual({
      provider: 'cnb',
      url: 'https://cnb.cool/soda-terminal/tool-downloads/-/releases/download/scanner-installer-v1.3.9/Soda-Scanner-Setup.exe',
      sha256: sha,
    })
    expect(directMirrorLabel('cnb', 'zh-CN', false)).toBe('国内镜像直下（CNB）')
    expect(directMirrorLabel('cnb', 'zh-CN', true)).toBe('联通/弱网改走国内镜像（CNB）')
    expect(directMirrorLabel('cnb', 'en', true)).toBe('Try CNB mirror')
    expect(directMirrorDescription(picked!, 'zh-CN')).toContain(sha.slice(0, 8))
  })
})
