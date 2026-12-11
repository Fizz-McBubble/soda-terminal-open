export type CnSponsorChannel = 'alipay' | 'wechat'
export type CnSponsorAmount = 'free' | '5' | '10' | '20' | '50' | '100'

export const cnSponsorChannels: Record<CnSponsorChannel, { label: string }> = {
  alipay: { label: '支付宝' },
  wechat: { label: '微信' },
}

export const cnSponsorQrImages: Record<CnSponsorChannel, Record<CnSponsorAmount, string>> = {
  alipay: {
    free: '/sponsor/alipay-qr.png',
    '5': '/sponsor/alipay-5-qr.png',
    '10': '/sponsor/alipay-10-qr.png',
    '20': '/sponsor/alipay-20-qr.png',
    '50': '/sponsor/alipay-50-qr.png',
    '100': '/sponsor/alipay-100-qr.png',
  },
  wechat: {
    free: '/sponsor/wechat-qr.png',
    '5': '/sponsor/wechat-5-qr.png',
    '10': '/sponsor/wechat-10-qr.png',
    '20': '/sponsor/wechat-20-qr.png',
    '50': '/sponsor/wechat-50-qr.png',
    '100': '/sponsor/wechat-100-qr.png',
  },
}

export const cnSponsorAmounts: readonly { value: CnSponsorAmount; label: string }[] = [
  { value: 'free', label: '随心支持' },
  { value: '5', label: '¥5 来罐汽水' },
  { value: '10', label: '¥10 邦布充能' },
  { value: '20', label: '¥20 六分街夜宵' },
  { value: '50', label: '¥50 终端续航' },
  { value: '100', label: '¥100 长线补给' },
]

export type GlobalSponsorTier = Readonly<{
  id: 'supporter' | 'backer' | 'shop'
  price: string
  label: string
}>

export const globalSponsorTiers: readonly GlobalSponsorTier[] = [
  { id: 'supporter', price: '$3/mo', label: 'Soda Supporter' },
  { id: 'backer', price: '$10/mo', label: 'Soda Backer' },
  { id: 'shop', price: '$3–$15', label: 'One-time Shop' },
]

export const cnSupporterPassUrl = '/sponsor/soda-terminal-holo-pass.html'

export const defaultGlobalPatreonUrl = 'https://www.patreon.com/c/SodaTerminal'

/**
 * Single configuration point for the international Patreon creator page.
 * Defaults to the published Soda Terminal Patreon page; set VITE_SODA_PATREON_URL
 * to override or pass an empty string to degrade safely without external links.
 */
const configuredPatreonUrl =
  typeof import.meta.env.VITE_SODA_PATREON_URL === 'string'
    ? import.meta.env.VITE_SODA_PATREON_URL
    : defaultGlobalPatreonUrl

export function normalizeSponsorExternalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' ? parsed.toString() : null
  } catch {
    return null
  }
}

export function resolveGlobalSponsorConfig(overridePatreonUrl?: string | null) {
  const raw = overridePatreonUrl === undefined ? configuredPatreonUrl : overridePatreonUrl
  return {
    patreonUrl: normalizeSponsorExternalUrl(raw),
    tiers: globalSponsorTiers,
  } as const
}
