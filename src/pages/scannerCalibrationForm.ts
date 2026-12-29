import {
  publicScannerDriveDiscData,
  publicScannerSetIdentities,
} from '../application/publicScannerCatalog'
import { assessScanImportItem, type ScanImportItem } from '../domain/scanImportStaging'
import type { AppLocale } from '../i18n'

export type CalibrationCandidate = ScanImportItem['candidate']
export function getCalibrationContext() {
  if (!publicScannerDriveDiscData) throw new Error('驱动盘规则暂不可用，请刷新页面后重试。')
  return {
    driveDiscSets: publicScannerDriveDiscData.driveDiscSets,
    driveDiscSetIdentities: publicScannerSetIdentities,
    rules: publicScannerDriveDiscData.rules,
    dataVersion: publicScannerDriveDiscData.dataVersion,
  }
}

export function calibrateSubStatValues(candidate: CalibrationCandidate): CalibrationCandidate {
  const calibrationContext = getCalibrationContext()
  return {
    ...candidate,
    subStats: candidate.subStats.map((row) => {
      const rule = candidate.rarity
        ? calibrationContext.rules.subStatStepsByRarity[candidate.rarity].find(
            (entry) => entry.stat === row.stat,
          )
        : undefined
      const upgrades =
        rule && row.value !== null
          ? ([0, 1, 2, 3, 4, 5].find(
              (count) => Math.abs(rule.baseValue * (count + 1) - row.value!) <= 0.051,
            ) ?? null)
          : null
      return { ...row, upgrades }
    }),
  }
}

export function calibrationIssues(item: ScanImportItem, candidate: CalibrationCandidate) {
  return assessScanImportItem({ ...item, candidate }, getCalibrationContext()).issues
}

export function calibrationFieldMessages(
  item: ScanImportItem,
  candidate: CalibrationCandidate,
  locale: AppLocale = 'zh-CN',
) {
  return calibrationIssues(item, candidate).map((issue) => ({
    ...issue,
    message: calibrationIssueMessage(issue, candidate, locale),
  }))
}

const calibrationCopy: Readonly<Record<string, readonly [string, string]>> = {
  missing_set: ['请选择盘面上的套装。', 'Choose the set shown on the disc.'],
  evidence_only_set: [
    '暂时无法确认这个套装。请对照游戏核对套装名称。',
    'Soda could not confirm this set. Check the set name in the game.',
  ],
  missing_slot: ['请选择号位。', 'Select the slot.'],
  missing_level: ['请填写强化等级。', 'Enter the enhancement level.'],
  missing_rarity: ['请选择稀有度。', 'Select the rank.'],
  missing_main_stat: ['请选择主词条。', 'Choose the main stat.'],
  missing_main_stat_value: [
    '请填写盘面上的主词条数值。',
    'Enter the value shown for the main stat.',
  ],
  duplicate: [
    '这张盘被重复识别，无法手动校准。请重新扫描。',
    'The scan recorded this disc more than once. Run a new scan to resolve it.',
  ],
  main_stat_value_mismatch: [
    '主词条数值与稀有度、强化等级不符。',
    'The main stat value does not match the rank and enhancement level.',
  ],
  level_out_of_range: [
    '强化等级超过该稀有度的上限。',
    'The enhancement level exceeds the maximum for this rank.',
  ],
  main_sub_stat_conflict: ['副词条不能与主词条相同。', 'A substat cannot match the main stat.'],
  duplicate_sub_stat: ['副词条不能重复。', 'Each substat must be unique.'],
}

function calibrationIssueMessage(
  issue: ReturnType<typeof calibrationIssues>[number],
  candidate: CalibrationCandidate,
  locale: AppLocale,
) {
  const isEn = locale === 'en'
  switch (issue.code) {
    case 'illegal_main_stat':
      if (!isEn)
        return candidate.slot == null
          ? '所选号位不能使用这个主词条。'
          : `${candidate.slot} 号位不能使用这个主词条。`
      return candidate.slot == null
        ? 'This main stat is not allowed in the selected slot.'
        : `Slot ${candidate.slot} does not allow this main stat.`
    case 'sub_stat_count': {
      const expected =
        candidate.rarity === 'S'
          ? candidate.level != null && candidate.level >= 3
            ? '4'
            : '3–4'
          : isEn
            ? 'up to 4'
            : '最多 4'
      return isEn
        ? `Expected ${expected} substats. The scan found ${candidate.subStats.length}. Check the disc in the game.`
        : `应有${expected} 条副词条，本次识别到 ${candidate.subStats.length} 条。请对照盘面核对。`
    }
    case 'missing_sub_stat':
    case 'sub_stat_value_mismatch': {
      const index = /^subStats\.(\d+)/u.exec(issue.field)?.[1]
      if (!isEn) {
        const label = index === undefined ? '副词条' : `副词条 ${Number(index) + 1}`
        return issue.code === 'missing_sub_stat'
          ? `${label}：请补全名称和盘面数值，数值须符合该稀有度。`
          : `${label}：数值与强化次数不符。`
      }
      const label = index === undefined ? 'Substat' : `Substat ${Number(index) + 1}`
      return issue.code === 'missing_sub_stat'
        ? `${label}: enter the name and the value shown on the disc. The value must match the disc rank.`
        : `${label}: the value does not match the number of enhancements.`
    }
    default:
      return (
        calibrationCopy[issue.code]?.[isEn ? 1 : 0] ??
        (isEn
          ? 'Compare the flagged details with the disc in the game.'
          : '请对照游戏核对标出的问题。')
      )
  }
}
