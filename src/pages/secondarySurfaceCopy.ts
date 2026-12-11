import { getAppLocale, useAppLocale, type AppLocale } from '../i18n'
import englishCopy from './secondarySurfaceCopy.en.json'

const english: Readonly<Partial<Record<string, string>>> = englishCopy

export function secondarySurfaceText(
  source: string,
  values: readonly unknown[] = [],
  locale: AppLocale = getAppLocale(),
) {
  const template =
    locale === 'en' && Object.hasOwn(english, source) ? (english[source] ?? source) : source
  return values.length
    ? template.replace(/\{(\d+)\}/gu, (_, index) => String(values[Number(index)]))
    : template
}

export function useSecondarySurfaceCopy() {
  const locale = useAppLocale()
  return (source: string, values?: readonly unknown[]) =>
    secondarySurfaceText(source, values, locale)
}
