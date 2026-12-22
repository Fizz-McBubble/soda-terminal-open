// Region belongs to the saved result, never the UI language or a guessed UID.
export const globalSnapshotRegions = ['America', 'Asia', 'Europe', 'TW,HK,MO'] as const
export type GlobalSnapshotRegion = (typeof globalSnapshotRegions)[number]

export function snapshotRegionLabel(region: GlobalSnapshotRegion, english: boolean) {
  if (english) return region === 'TW,HK,MO' ? 'TW, HK, MO' : region
  return { America: '美服', Asia: '亚服', Europe: '欧服', 'TW,HK,MO': '台港澳服' }[region]
}
