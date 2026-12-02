import type { DriveDiscImportSetIdentity } from '../domain/discImport'
import { publicDriveDiscData } from './publicDataProjection'

/** Import identities only. Candidate sets do not carry combat effects into the browser. */
const candidateScanSetIdentities: DriveDiscImportSetIdentity[] = [
  { id: 'set-34100', name: '谶羽之誓', aliases: ['谶羽之誓'], effectStatus: 'candidate' },
  {
    id: 'set-34200',
    name: '荆棘玫瑰',
    aliases: ['棘刺玫瑰', '荆棘玫瑰', 'Thorned Rose', 'ThornedRose'],
    effectStatus: 'candidate',
  },
  {
    id: 'set-34300',
    name: '星之碑',
    aliases: ['星之碑', 'Monument of the Star', 'MonumentOfTheStar'],
    effectStatus: 'candidate',
  },
  {
    id: 'set-34400',
    name: '赤翼夜曲',
    aliases: ['赤翼夜曲', 'Bloodwing Nocturne', 'BloodwingNocturne'],
    effectStatus: 'candidate',
  },
]

export const publicScannerDriveDiscData = publicDriveDiscData

export const publicScannerSetIdentities: DriveDiscImportSetIdentity[] = [
  ...(publicDriveDiscData?.driveDiscSets ?? []),
  ...candidateScanSetIdentities,
]
