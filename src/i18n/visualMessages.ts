import { interpolate, type TranslationParams } from './interpolate'
import { useAppLocale } from './useAppLocale'

// The viewer and trial controls use these labels without the desktop dictionaries.
export const visualMessages = {
  'zh-CN': {
    'ui.popover.closeDefault': '关闭说明',
    'ui.visual.loading': '图片加载中',
    'ui.visual.error': '图片加载失败',
    'ui.visual.cacheMissing': '图片未加载',
    'ui.visual.sourceMissing': '此图暂缺',
    'ui.visual.ariaLabel': '{name}，{status}',
    'ui.visual.alt': '{name}图鉴图像',
  },
  en: {
    'ui.popover.closeDefault': 'Close details',
    'ui.visual.loading': 'Loading image',
    'ui.visual.error': 'Image failed',
    'ui.visual.cacheMissing': 'Not cached',
    'ui.visual.sourceMissing': 'No image',
    'ui.visual.ariaLabel': '{name}, {status}',
    'ui.visual.alt': '{name} catalog image',
  },
} as const

export function useVisualMessage() {
  const messages = visualMessages[useAppLocale()]
  return (key: keyof typeof messages, params?: TranslationParams) =>
    interpolate(messages[key], params)
}
