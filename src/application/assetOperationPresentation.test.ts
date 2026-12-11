import { afterEach, expect, it } from 'vitest'
import { resetAppLocaleForTest, setAppLocale } from '../i18n'
import { assetOperationErrorMessage } from './assetOperationPresentation'

afterEach(() => resetAppLocaleForTest())

it('preserves the distinction between stale selections and protected Drive Discs in English', () => {
  setAppLocale('en')
  const stale = Object.assign(new Error('批量选择中有驱动盘已更新或消失，请刷新后重新确认。'), {
    code: 'selection_changed',
  })
  expect(assetOperationErrorMessage(stale, 'Deletion failed.')).toContain('Refresh the page')
  expect(stale.code).toBe('selection_changed')
  expect(
    assetOperationErrorMessage(
      new Error('所选驱动盘仍受当前装备、已保存方案保护，请先解除关系再删除。'),
      'Deletion failed.',
    ),
  ).toBe(
    'The selected Drive Discs are currently equipped and referenced by a saved plan. Remove those protections or references before deleting.',
  )
})

it('keeps unknown implementation details out of English assets and preserves safe Chinese copy', () => {
  const error = new Error('不可用的本机失败详情')
  expect(assetOperationErrorMessage(error, 'Try again.', 'en')).toBe('Try again.')
  expect(assetOperationErrorMessage(error, '请重试。', 'zh-CN')).toBe(error.message)
})
