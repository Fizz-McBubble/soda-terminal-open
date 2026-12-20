import type { DriveDisc } from '../domain/schemas'
export const date = '2026-12-14T00:00:00Z'
export const accountId = 'account-mark-fixture'
export const disc: DriveDisc = {
  id: 'test-1',
  setId: 'set-woodpecker-electro',
  slot: 1,
  rarity: 'S',
  level: 15,
  mainStat: 'hp_flat',
  subStats: [
    { stat: 'def_percent', value: 9.6, upgrades: 1 },
    { stat: 'atk_flat', value: 38, upgrades: 1 },
    { stat: 'crit_rate', value: 7.2, upgrades: 2 },
    { stat: 'def_flat', value: 15, upgrades: 0 },
  ],
  locked: false,
  favorite: false,
  tags: [],
  createdAt: date,
  updatedAt: date,
  dataVersion: '3.4',
}
