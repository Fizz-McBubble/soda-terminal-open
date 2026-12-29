import {
  incrementalScanChangeNotice,
  incrementalScanReplacementNotice,
} from '../domain/scanImportScope'
import type { AppLocale } from '../i18n/locale'

export const partialScanWarning = {
  'zh-CN': '补扫结果不能替换整个仓库。请使用完整扫描，原有驱动盘未改动。',
  en: 'A partial scan cannot replace your inventory. Run a full scan. Your Drive Discs are unchanged.',
}

const failures = {
  file: {
    'zh-CN': '无法打开扫描结果，请重新选择画面扫描导出的原始 JSON 文件。',
    en: 'Could not open this scan result. Choose the original JSON file exported by Screen Scan.',
  },
  check: {
    'zh-CN': '未能检查扫描结果，请重试。账户仓库未改动。',
    en: 'Could not check the scan result. Try again. Your inventory is unchanged.',
  },
  correct: {
    'zh-CN': '未能保存校准，请对照游戏中的驱动盘核对后重试。',
    en: 'Could not save this correction. Check the disc in the game and try again.',
  },
  import: {
    'zh-CN': '更新失败，账户仓库未改动，请重试。',
    en: 'Could not update the inventory. Your inventory is unchanged. Try again.',
  },
} satisfies Record<string, Record<AppLocale, string>>

/** The local import APIs still throw untyped errors. Show only reviewed recovery instructions. */
export function scannerImportFailureCopy(
  error: unknown,
  action: keyof typeof failures,
): Record<AppLocale, string> {
  const message = error instanceof Error ? error.message : ''
  switch (message) {
    case '仓库已更新，请重新检查本次扫描结果。':
      return {
        'zh-CN': '仓库已更新，请重新检查本次扫描结果。',
        en: 'Your inventory changed. Check this scan result again.',
      }
    case '账户资料已变化，请重新检查':
    case '当前活动账号已变化，请返回账号范围后重试。':
      return {
        'zh-CN': '账户资料已变化，请重新核对目标账户和扫描结果。',
        en: 'The account or its data changed. Check the target account and scan result again.',
      }
    case '当前账号中不存在该复核批次。':
    case '当前账号中不存在该复核记录。':
    case '当前扫描批次已变化，请重读后重新校准。':
    case '复核草稿已被其他页面更新，请重读后重新确认。':
    case '复核草稿已被其他页面更新，请重读后重新预检。':
      return {
        'zh-CN': '扫描结果已变化，请重新打开最新结果并核对。',
        en: 'The scan result changed. Reopen the latest result and check it again.',
      }
    case '当前账户已有不完整的同源识别结果，未覆盖。':
      return {
        'zh-CN': '上次保存的扫描结果不完整。请返回「扫描与导入」重新读取。账户仓库未改动。',
        en: 'The saved result is incomplete. Return to Scan & Import to read it again. Your inventory is unchanged.',
      }
    case '当前装备无法与扫描结果唯一对应':
      return {
        'zh-CN': '当前装备无法与扫描结果唯一对应。请核对原有驱动盘后再试，仓库未改动。',
        en: 'Soda could not match the scanned discs to your current equipment. Review the existing discs and try again. Your inventory is unchanged.',
      }
    case '稳定身份回接产生重复驱动盘 ID，事务未写入。':
      return {
        'zh-CN': '有多条扫描结果对应同一张旧盘，仓库未改动。请核对扫描结果后重试。',
        en: 'Several scan results matched the same existing disc. Your inventory is unchanged. Check the scan result and try again.',
      }
    case incrementalScanChangeNotice:
    case incrementalScanReplacementNotice:
      return partialScanWarning
    case '账号正式仓库数量校验失败，事务已回滚。':
    case '账号正式仓库增量守恒校验失败，事务已回滚。':
      return {
        'zh-CN': '导入后的驱动盘数量与预期不符，仓库已恢复原样。请核对扫描结果后重试。',
        en: 'The number of imported discs did not match the expected total. Your inventory is unchanged. Check the scan result and try again.',
      }
    default:
      return failures[action]
  }
}
