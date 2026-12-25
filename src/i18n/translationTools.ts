import { interpolate, type TranslationParams } from './interpolate'
import { useCallback } from 'react'
import { useAppLocale } from './useAppLocale'
import { getAppLocale, setAppLocale, type AppLocale } from './locale'

export type { TranslationParams } from './interpolate'

export function createTranslator<Key extends string>(
  zh: Readonly<Record<Key, string>>,
  en: Readonly<Record<Key, string>>,
) {
  return (key: Key, params?: TranslationParams, locale: AppLocale = getAppLocale()): string => {
    const catalog = locale === 'en' ? en : zh
    return interpolate(catalog[key] ?? zh[key] ?? key, params)
  }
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

export { useAppLocale }

export function useTranslations<Key extends string>(
  translate: (key: Key, params?: TranslationParams, locale?: AppLocale) => string,
) {
  const locale = useAppLocale()
  const t = useCallback(
    (key: Key, params?: TranslationParams) => translate(key, params, locale),
    [locale, translate],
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
