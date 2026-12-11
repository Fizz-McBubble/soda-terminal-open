import { getAppLocale, type AppLocale } from '../i18n/locale'
import { playerErrorMessage } from './playerErrorMessage'

const knownAssetErrors: Readonly<Record<string, string>> = {
  '当前代理人已不存在，请刷新后重新确认。':
    'This Agent is no longer available. Refresh the page and confirm again.',
  '代理人等级与突破阶段不匹配。':
    'The Agent level does not match the promotion stage. Review both values.',
  '所选音擎无法记录，请刷新目录后重新选择。':
    'The selected W-Engine could not be saved. Refresh the catalog and choose it again.',
  '当前音擎等级必须为 0–60。': 'Set the W-Engine level to a value from 0 to 60.',
  '当前音擎精炼必须为 1–5。': 'Set the W-Engine refinement to a value from 1 to 5.',
  '当前音擎突破阶段必须为 0–5 或未确认。':
    'Choose a W-Engine promotion stage from 0 to 5 or mark it as unconfirmed.',
  '当前音擎等级与突破阶段不匹配。':
    'The W-Engine level does not match the promotion stage. Review both values.',
  '当前账户已经切换，请刷新后重新确认。':
    'The active account changed. Refresh the page and confirm again.',
  '正在读取当前账户，请稍候再保存。':
    'The current account is loading. Wait for it to finish before saving.',
  '这张驱动盘已被扫描、导入或恢复更新，请刷新后重新确认。':
    'A scan, import, or restore updated this Drive Disc. Refresh the page and confirm again.',
  '代理人资料已更新，请刷新后重新确认。':
    'This Agent’s data changed. Refresh the page and confirm again.',
  '代理人资料保存后未能重新读取。':
    'The Agent was saved, but the new data could not be loaded. Refresh the page.',
  '邦布资料保存后未能重新读取。':
    'The Bangboo was saved, but the new data could not be loaded. Refresh the page.',
  '邦布资料已更新，请刷新后重新确认。':
    'This Bangboo’s data changed. Refresh the page and confirm again.',
  '批量选择中有驱动盘已消失，请刷新后重新确认。':
    'A selected Drive Disc is no longer available. Refresh the page and review your selection.',
  '批量选择中有驱动盘已更新或消失，请刷新后重新确认。':
    'A selected Drive Disc changed or is no longer available. Refresh the page and review your selection.',
  '请先创建并选择本机账户。': 'Create and select a local account first.',
  '请先选择本机账户。': 'Select a local account first.',
  '账户已不存在，请刷新后重新确认。':
    'This account is no longer available. Refresh the page and confirm again.',
  '账号不存在。': 'This account is no longer available.',
  '账号不存在或已归档。': 'This account is missing or archived. Choose an active account.',
  '账号名称不能为空。': 'Enter an account name.',
  '账号名称不能超过 40 个字符。': 'Use an account name of 40 characters or fewer.',
  '目标账户身份已变化，请重新检查并确认恢复范围。':
    'The restore target changed. Check the backup and confirm the restore scope again.',
  '恢复副本名称无效。': 'Enter a name of 40 characters or fewer for the restored copy.',
  '该备份的稳定账号已存在；请使用完整替换确认，而不是创建副本。':
    'This backup matches an account already on this device. Review and confirm a full replacement to restore it.',
  '恢复副本标识已存在，请重新确认。':
    'This recovery identity is already in use. Review the backup and confirm again.',
  '快读恢复副本已变化或无法核对，请重新选择。':
    'The Quick Read recovery copy changed or could not be verified. Select it again.',
  '请明确确认已下载并保管此恢复副本。': 'Confirm that you downloaded and saved this recovery copy.',
  '恢复副本已变化，未移除。':
    'The recovery copy changed. Review the current copy before removing it.',
  '请明确确认已下载并保管此恢复副本的原始记录。':
    'Confirm that you downloaded and saved the original record of this recovery copy.',
  '恢复副本原记录已变化，未移除。':
    'The original recovery record changed. Review it before removing it.',
  '恢复副本已变为可识别记录，请重新检查后再操作。':
    'The recovery copy can now be read. Inspect it again before continuing.',
  '恢复副本包含无法安全导出的值，不能确认保管或移除。':
    'The recovery copy contains data that cannot be exported safely. Keep the copy on this device.',
}

const discProtection = new Map([
  ['已锁定', 'locked'],
  ['收藏', 'favorited'],
  ['当前装备', 'currently equipped'],
  ['已保存方案', 'referenced by a saved plan'],
])

/** Localize known domain decisions at the asset consumer. Error objects and their codes stay intact. */
export function assetOperationErrorMessage(
  error: unknown,
  fallback: string,
  locale: AppLocale = getAppLocale(),
) {
  if (locale !== 'en') return playerErrorMessage(error, fallback)

  const message = (
    error instanceof Error ? error.message : typeof error === 'string' ? error : ''
  ).trim()
  if (Object.hasOwn(knownAssetErrors, message)) return knownAssetErrors[message]
  const protectedSelection = /^所选驱动盘仍受(.+)保护，请先解除关系再删除。$/u.exec(message)
  if (protectedSelection) {
    const reasons = protectedSelection[1]!.split('、').map((reason) => discProtection.get(reason))
    if (reasons.every((reason) => reason !== undefined)) {
      return (
        'The selected Drive Discs are ' +
        new Intl.ListFormat('en').format(reasons) +
        '. Remove those protections or references before deleting.'
      )
    }
  }
  return fallback
}

export const assetPageCopy = {
  saved: () => assetCopy('已保存到当前账户。', 'Saved to the current account.'),
  saveFailed: () => assetCopy('保存失败。', 'Could not save changes. Try again.'),
  switched: () => assetCopy('已切换账户。', 'Switched accounts.'),
  defaultAgentFailed: () =>
    assetCopy(
      '未能记住默认代理人；本次选择仍然有效。',
      'The default Agent could not be saved. Your current selection is still active.',
    ),
  discsDeleted: (count: number) =>
    assetCopy(
      '已从当前账户删除 ' + count + ' 张驱动盘，关联鉴定与配装引用已同步清理。',
      'Removed ' +
        count +
        (count === 1 ? ' Drive Disc' : ' Drive Discs') +
        ' from the current account and cleared related appraisal and loadout references.',
    ),
  accountDeleted: (name: string, hasNext: boolean) =>
    assetCopy(
      '已永久删除“' + name + '”' + (hasNext ? '，并切换到剩余账户。' : '。本机当前没有账户。'),
      'Permanently deleted “' +
        name +
        '”. ' +
        (hasNext
          ? 'Switched to another local account.'
          : 'There are no accounts left on this device.'),
    ),
}

function assetCopy(zh: string, en: string) {
  return getAppLocale() === 'en' ? en : zh
}
