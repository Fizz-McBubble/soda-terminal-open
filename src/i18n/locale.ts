export type AppLocale = 'zh-CN' | 'en'

export const DEFAULT_LOCALE: AppLocale = 'zh-CN'
export const SUPPORTED_LOCALES: readonly AppLocale[] = ['zh-CN', 'en'] as const
export const LOCALE_STORAGE_KEY = 'soda-terminal-locale-v1'

export function normalizeLocale(raw: string | null | undefined): AppLocale | null {
  if (!raw) return null
  const normalized = raw.trim().toLowerCase()
  if (!normalized) return null
  if (normalized === 'zh' || normalized.startsWith('zh-') || normalized.startsWith('zh_')) {
    return 'zh-CN'
  }
  if (normalized === 'en' || normalized.startsWith('en-') || normalized.startsWith('en_')) {
    return 'en'
  }
  return null
}

function readQueryLocale(): AppLocale | null {
  if (typeof window === 'undefined') return null
  try {
    const params = new URLSearchParams(window.location.search)
    return normalizeLocale(params.get('lang') ?? params.get('locale'))
  } catch {
    return null
  }
}

function readStoredLocale(): AppLocale | null {
  if (typeof window === 'undefined') return null
  try {
    return normalizeLocale(window.localStorage.getItem(LOCALE_STORAGE_KEY))
  } catch {
    return null
  }
}

export function detectInitialLocale(): AppLocale {
  if (typeof window === 'undefined' || import.meta.env.MODE === 'test') {
    return DEFAULT_LOCALE
  }
  return readQueryLocale() ?? readStoredLocale() ?? DEFAULT_LOCALE
}

export function persistExplicitQueryLocale(): void {
  if (typeof window === 'undefined' || import.meta.env.MODE === 'test') return
  const queryLocale = readQueryLocale()
  if (!queryLocale) return
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, queryLocale)
  } catch {
    // Storage may be unavailable in private browsing modes.
  }
}

export function syncUrlLocaleParam(locale: AppLocale): void {
  if (typeof window === 'undefined' || import.meta.env.MODE === 'test') return
  try {
    const url = new URL(window.location.href)
    url.searchParams.delete('locale')
    if (locale === 'en') url.searchParams.set('lang', 'en')
    else url.searchParams.delete('lang')
    const next = `${url.pathname}${url.search}${url.hash}`
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`
    if (next !== current) window.history.replaceState(window.history.state, '', next)
  } catch {
    // Ignore restricted history APIs.
  }
}

const DOCUMENT_DESCRIPTIONS: Readonly<Record<AppLocale, string>> = {
  'zh-CN': 'Soda Terminal - 清爽、聪明、可解释的绝区零养成决策终端',
  en: 'Plan Zenless Zone Zero teams with your own Agents and Drive Discs. Compare builds, save a team and gear the next one without reusing its Discs.',
}

export function syncDocumentLocale(locale: AppLocale): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  if (root.lang !== locale) root.lang = locale
  if (root.dataset.sodaLocale !== locale) root.dataset.sodaLocale = locale
  const description = document.querySelector<HTMLMetaElement>('meta[name="description"]')
  if (description && description.content !== DOCUMENT_DESCRIPTIONS[locale]) {
    description.content = DOCUMENT_DESCRIPTIONS[locale]
  }
}

let currentLocale: AppLocale = detectInitialLocale()
const listeners = new Set<() => void>()

export function getAppLocale(): AppLocale {
  return currentLocale
}

export function setAppLocale(locale: AppLocale, options: { persist?: boolean } = {}): void {
  const { persist = true } = options
  if (persist && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale)
    } catch {
      // Storage may be unavailable in private browsing modes.
    }
  }
  syncDocumentLocale(locale)
  if (currentLocale === locale) return
  currentLocale = locale
  for (const listener of listeners) listener()
}

export function resetAppLocaleForTest(locale: AppLocale = DEFAULT_LOCALE): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(LOCALE_STORAGE_KEY)
    } catch {
      // Ignore storage failures in restricted test environments.
    }
  }
  syncDocumentLocale(locale)
  if (currentLocale === locale) return
  currentLocale = locale
  for (const listener of listeners) listener()
}

export function subscribeAppLocale(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
