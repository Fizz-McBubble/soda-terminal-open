import { useSyncExternalStore } from 'react'
import { getAppLocale, subscribeAppLocale, type AppLocale } from './locale'

export function useAppLocale(): AppLocale {
  return useSyncExternalStore(subscribeAppLocale, getAppLocale, () => 'zh-CN')
}
