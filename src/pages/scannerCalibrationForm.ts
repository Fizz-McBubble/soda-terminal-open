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
    message:
      locale === 'en'
        ? englishCalibrationIssue(issue, candidate)
        : issue.code === 'duplicate'
          ? '这张盘的扫描身份重复，需要重新扫描，暂不能通过手动校准处理。'
          : issue.code === 'missing_sub_stat'
            ? `${issue.message.replace('信息不完整。', '')}请补全名称和盘面数值；数值须符合该稀有度。`
            : issue.message,
  }))
}

const calibrationEnglishByCode: Readonly<Record<string, string>> = {
  missing_set: 'Choose a verified Drive Disc set.',
  evidence_only_set:
    'Only screenshot evidence exists for this set. Confirm its official identity manually.',
  missing_slot: 'Select the slot.',
  missing_level: 'Enter the enhancement level.',
  missing_rarity: 'Select the rank.',
  missing_main_stat: 'Choose the main stat.',
  missing_main_stat_value: 'Enter the value shown for the main stat.',
  duplicate: 'The scan found a duplicate disc identity. Run a new scan to resolve it.',
  main_stat_value_mismatch: 'The main stat value does not match the rank and enhancement level.',
  level_out_of_range: 'The enhancement level exceeds the maximum for this rank.',
  main_sub_stat_conflict: 'A substat cannot match the main stat.',
  duplicate_sub_stat: 'Each substat must be unique.',
}

export function englishCalibrationIssue(
  issue: ReturnType<typeof calibrationIssues>[number],
  candidate: CalibrationCandidate,
) {
  switch (issue.code) {
    case 'illegal_main_stat':
      return candidate.slot == null
        ? 'This main stat is not allowed in the selected slot.'
        : `Slot ${candidate.slot} does not allow this main stat.`
    case 'sub_stat_count':
      return candidate.rarity === 'S' && candidate.level != null && candidate.level >= 3
        ? 'This disc needs four substats at its current rank and enhancement level.'
        : 'Check the number of substats shown on the disc. No more than four are allowed.'
    case 'missing_sub_stat':
    case 'sub_stat_value_mismatch': {
      const index = /^subStats\.(\d+)/u.exec(issue.field)?.[1]
      const label = index === undefined ? 'Substat' : `Substat ${Number(index) + 1}`
      return issue.code === 'missing_sub_stat'
        ? `${label}: enter the name and the value shown on the disc. The value must match the disc rank.`
        : `${label}: the value does not match the number of enhancements.`
    }
    default:
      return (
        calibrationEnglishByCode[issue.code] ??
        'Compare the flagged details with the disc in the game.'
      )
  }
}
