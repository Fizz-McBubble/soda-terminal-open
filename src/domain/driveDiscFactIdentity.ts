import type { DriveDisc } from './schemas'

export function driveDiscFactIdentity(
  disc: Pick<DriveDisc, 'setId' | 'slot' | 'level' | 'rarity' | 'mainStat' | 'subStats'>,
) {
  return JSON.stringify({
    setId: disc.setId,
    slot: disc.slot,
    level: disc.level,
    rarity: disc.rarity ?? null,
    mainStat: disc.mainStat,
    subStats: disc.subStats
      .map(({ stat, value, upgrades }) => ({ stat, value, upgrades }))
      .toSorted((left, right) =>
        `${left.stat}:${left.value}:${left.upgrades}`.localeCompare(
          `${right.stat}:${right.value}:${right.upgrades}`,
        ),
      ),
  })
}
