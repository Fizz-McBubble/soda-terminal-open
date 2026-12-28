// Shared by the two native consumers. Raw server strings are never displayed.
const issues = {
  outline_missing: ['选中框未能辨认', 'Could not read the selection outline'],
  outline_multiple: ['同时检测到多个选中框', 'Multiple selection outlines detected'],
  outline_displaced: ['选中框未移到预期行列', 'The selection did not move to the expected cell'],
  position_conflict: ['盘面与滚动位置不一致', 'Grid and scroll positions disagree'],
  grid_moving: ['盘面仍在变化', 'The grid was still changing'],
  position_unclear: ['无法确认翻过一整行', 'Could not confirm one full row'],
  incomplete: ['确认帧不足', 'Too few consistent frames'],
  row_uncertain: ['翻行位置未确认', 'Could not confirm the new row'],
  identity_uncertain: [
    '未识别出当前盘，请保持详情完整可见',
    'Could not read this disc. Keep the details visible.',
  ],
  order_mismatch: [
    '盘位不符，已停止。恢复稀有度默认排序、清空筛选并回到顶部。库存有变时先快读更新并重新分析。仅顺序仍不符时，可用画面扫描更新顺序，无需删除账户。',
    'Order mismatch. Clear filters, restore default rarity sorting and return to the top. If inventory changed, import a fresh Quick Read and analyze again. If only the order still differs, you can use Screen Scan to update positions. Keep your account.',
  ],
  inventory_changed: [
    '仓库数量已变，请更新库存后重新分析。',
    'Inventory size changed. Refresh your inventory and analyze again.',
  ],
  panel_unstable: [
    '详情画面未稳定，请等画面流畅后重试。',
    'Disc details did not settle. Retry when the image is stable.',
  ],
  readback_uncertain: [
    '标记后状态未确认，请先检查游戏内标记',
    'Could not confirm the mark. Check it in the game first',
  ],
  panel_changed: [
    '点击前盘面或标记已变化，已停止。先核对游戏内标记，保持详情可见、画面稳定后再试。无需删除账户。',
    'The disc or mark changed before the click. Check in-game marks first. Keep details visible and the screen steady when retrying. Keep your account.',
  ],
} as const

export type DiscPositionIssue = keyof typeof issues

export function isDiscPositionIssue(value: unknown): value is DiscPositionIssue {
  return typeof value === 'string' && Object.hasOwn(issues, value)
}

export function discPositionProblem(value: unknown, en: boolean) {
  return isDiscPositionIssue(value) ? issues[value][en ? 1 : 0] : undefined
}
