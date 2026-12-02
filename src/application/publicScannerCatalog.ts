import type { DriveDiscImportSetIdentity } from '../domain/discImport'
import { publicDriveDiscData } from './publicDataProjection'
import { activeDiscImportSetIdentities } from '../gameDataPacks/active/driveDiscOverlay'

/** Import identities only. Candidate sets do not carry combat effects into the browser. */
const candidateScanSetIdentities: DriveDiscImportSetIdentity[] = [
  { id: 'set-34100', name: '谶羽之誓', aliases: ['谶羽之誓'], effectStatus: 'candidate' },
  {
    id: 'set-34200',
    name: '荆棘玫瑰',
    aliases: ['棘刺玫瑰', '荆棘玫瑰', 'Thorned Rose', 'ThornedRose'],
    effectStatus: 'candidate',
  },
  ...activeDiscImportSetIdentities,
]

export const publicScannerDriveDiscData = publicDriveDiscData

export const publicScannerSetIdentities: DriveDiscImportSetIdentity[] = [
  ...(publicDriveDiscData?.driveDiscSets ?? []),
  ...candidateScanSetIdentities,
]
