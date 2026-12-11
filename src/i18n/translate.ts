import { useCallback, useSyncExternalStore } from 'react'
import { getAppLocale, setAppLocale, subscribeAppLocale, type AppLocale } from './locale'
import { messagesEn } from './messages.en'
import { messagesZhCn, type MessageKey } from './messages.zh-CN'

export type TranslationParams = Record<string, string | number>

const catalogs: Record<AppLocale, Readonly<Record<MessageKey, string>>> = {
  'zh-CN': messagesZhCn,
  en: messagesEn,
}

function interpolate(template: string, params?: TranslationParams): string {
  if (!params) return template
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (token, key: string) =>
    Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : token,
  )
}

export function translate(
  key: MessageKey,
  params?: TranslationParams,
  locale: AppLocale = getAppLocale(),
): string {
  const catalog = catalogs[locale] ?? messagesZhCn
  const template = catalog[key] ?? messagesZhCn[key] ?? key
  return interpolate(template, params)
}

export function formatLocaleNumber(
  value: number,
  options?: Intl.NumberFormatOptions,
  locale: AppLocale = getAppLocale(),
): string {
  if (!Number.isFinite(value)) return '—'
  try {
    return new Intl.NumberFormat(locale, options).format(value)
  } catch {
    return String(value)
  }
}

export function formatLocalePercent(
  ratio: number,
  maximumFractionDigits = 1,
  locale: AppLocale = getAppLocale(),
): string {
  return formatLocaleNumber(ratio, { style: 'percent', maximumFractionDigits }, locale)
}

export function formatLocaleDate(
  value: Date | string | number,
  options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' },
  locale: AppLocale = getAppLocale(),
): string {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  try {
    return new Intl.DateTimeFormat(locale, options).format(date)
  } catch {
    return date.toISOString().slice(0, 10)
  }
}

export function useAppLocale(): AppLocale {
  return useSyncExternalStore(subscribeAppLocale, getAppLocale, () => 'zh-CN')
}

export function useI18n() {
  const locale = useAppLocale()
  const t = useCallback(
    (key: MessageKey, params?: TranslationParams) => translate(key, params, locale),
    [locale],
  )
  const formatNumber = useCallback(
    (value: number, options?: Intl.NumberFormatOptions) =>
      formatLocaleNumber(value, options, locale),
    [locale],
  )
  const formatPercent = useCallback(
    (ratio: number, maximumFractionDigits = 1) =>
      formatLocalePercent(ratio, maximumFractionDigits, locale),
    [locale],
  )
  const formatDate = useCallback(
    (value: Date | string | number, options?: Intl.DateTimeFormatOptions) =>
      formatLocaleDate(value, options, locale),
    [locale],
  )
  const setLocale = useCallback((next: AppLocale) => {
    setAppLocale(next)
  }, [])
  return { locale, setLocale, t, formatNumber, formatPercent, formatDate }
}
