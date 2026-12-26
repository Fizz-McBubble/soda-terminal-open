export type TranslationParams = Record<string, string | number>

export function interpolate(template: string, params?: TranslationParams): string {
  if (!params) return template
  return template.replace(/\{([a-zA-Z0-9_]+)(\|s)?\}/g, (token, key: string, suffix?: string) => {
    if (!Object.prototype.hasOwnProperty.call(params, key)) return token
    const value = params[key]
    if (suffix) return value === 1 || value === '1' ? '' : 's'
    return String(value)
  })
}
