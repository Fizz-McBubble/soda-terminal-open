import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Heart, QrCode, X } from 'lucide-react'
import { useI18n } from '../i18n/core'
import {
  cnSponsorAmounts,
  cnSponsorChannels,
  cnSponsorQrImages,
  cnSupporterPassUrl,
  resolveGlobalSponsorConfig,
  type CnSponsorAmount,
  type CnSponsorChannel,
  type GlobalSponsorTier,
} from './sponsorConfig'
import './SponsorSupport.css'

type SponsorState = {
  channel: CnSponsorChannel
  amount: CnSponsorAmount
  patreonUrl: string | null
  globalTiers: readonly GlobalSponsorTier[]
  setChannel: (channel: CnSponsorChannel) => void
  setAmount: (amount: CnSponsorAmount) => void
  openDialog: (channel: CnSponsorChannel, opener: HTMLElement) => void
}

const SponsorContext = createContext<SponsorState | null>(null)

function useSponsor() {
  const state = useContext(SponsorContext)
  if (!state) throw new Error('Sponsor UI must be inside SponsorProvider')
  return state
}

export function FizzCardLink() {
  const { locale } = useI18n()
  const english = locale === 'en'
  return (
    <a
      className="fizz-card-link"
      aria-label={english ? 'Proxy Soda Card · Personalize and download for free' : undefined}
      href={`${cnSupporterPassUrl}?tier=soda&lang=${english ? 'en' : 'zh-CN'}`}
      target="_blank"
      rel="noopener noreferrer"
    >
      <span className="fizz-card-link__art" aria-hidden="true">
        <i />
      </span>
      <span>
        <strong>{english ? 'Soda Card' : '绳匠气泡卡'}</strong>
        <small>{english ? 'Free download' : '免费署名 · 下载'}</small>
      </span>
    </a>
  )
}

const englishAmountLabels: Record<CnSponsorAmount, string> = {
  free: 'Any amount',
  '5': '¥5',
  '10': '¥10',
  '20': '¥20',
  '50': '¥50',
  '100': '¥100',
}

const paymentLabel = (channel: CnSponsorChannel, english: boolean) =>
  english ? (channel === 'alipay' ? 'Alipay' : 'WeChat Pay') : cnSponsorChannels[channel].label

function qrImage(channel: CnSponsorChannel, amount: CnSponsorAmount) {
  return cnSponsorQrImages[channel][amount]
}

function amountHint(amount: CnSponsorAmount, channel: CnSponsorChannel, english: boolean) {
  if (english) return `${paymentLabel(channel, true)} · ${englishAmountLabels[amount]}`
  if (amount === 'free') return `${cnSponsorChannels[channel].label} · 随心支持，金额你决定`
  const label = cnSponsorAmounts.find((option) => option.value === amount)?.label
  return `${cnSponsorChannels[channel].label} · ${label}`
}

function QrImage({ channel, amount }: { channel: CnSponsorChannel; amount: CnSponsorAmount }) {
  const src = qrImage(channel, amount)
  // Remount on every selection so an earlier code cannot paint under the new amount.
  return <SelectedQr key={src} src={src} />
}

function SelectedQr({ src }: { src: string }) {
  const { locale } = useI18n()
  const [unavailable, setUnavailable] = useState(() => navigator.onLine === false)
  useEffect(() => {
    if (!unavailable) return
    const reconnect = () => setUnavailable(false)
    window.addEventListener('online', reconnect)
    return () => window.removeEventListener('online', reconnect)
  }, [unavailable])
  if (unavailable) {
    return (
      <span className="sponsor-qr sponsor-qr--unavailable" role="status">
        {locale === 'en' ? 'Unavailable' : '暂不可用'}
      </span>
    )
  }
  return (
    <span className="sponsor-qr" aria-hidden="true">
      <img
        src={src}
        alt=""
        draggable="false"
        loading="lazy"
        decoding="async"
        onError={() => setUnavailable(true)}
      />
    </span>
  )
}

function Amounts({ compact = false }: { compact?: boolean }) {
  const { amount, setAmount } = useSponsor()
  const { locale, t } = useI18n()
  return (
    <div
      className={`sponsor-amounts ${compact ? 'is-compact' : ''}`}
      role="group"
      aria-label={t('sponsor.dialog.amountAria')}
    >
      {cnSponsorAmounts.map((option) => (
        <button
          key={option.value}
          type="button"
          className={amount === option.value ? 'is-selected' : undefined}
          aria-pressed={amount === option.value}
          onClick={() => setAmount(option.value)}
        >
          {compact && option.value !== 'free'
            ? `¥${option.value}`
            : locale === 'en'
              ? englishAmountLabels[option.value]
              : option.label}
        </button>
      ))}
    </div>
  )
}

export function SponsorProvider({
  children,
  globalPatreonUrl,
}: {
  children: ReactNode
  globalPatreonUrl?: string | null
}) {
  const { locale, t } = useI18n()
  const [channel, setChannel] = useState<CnSponsorChannel>('alipay')
  const [amount, updateAmount] = useState<CnSponsorAmount>('free')
  const [expanded, setExpanded] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLElement>(null)
  const globalConfig = resolveGlobalSponsorConfig(globalPatreonUrl)

  useEffect(() => {
    if (expanded && !dialog.current?.open) dialog.current?.showModal()
  }, [expanded])

  const openDialog = useCallback((nextChannel: CnSponsorChannel, trigger: HTMLElement) => {
    opener.current = trigger
    setChannel(nextChannel)
    setExpanded(true)
  }, [])

  const setAmount = useCallback((nextAmount: CnSponsorAmount) => {
    updateAmount(nextAmount)
  }, [])

  const contextValue = useMemo(
    () => ({
      channel,
      amount,
      patreonUrl: globalConfig.patreonUrl,
      globalTiers: globalConfig.tiers,
      setChannel,
      setAmount,
      openDialog,
    }),
    [channel, amount, globalConfig.patreonUrl, globalConfig.tiers, setAmount, openDialog],
  )

  const english = locale === 'en'
  const dialogTitle = english ? t('sponsor.dialog.titleCnFallback') : t('sponsor.dialog.title')

  return (
    <SponsorContext.Provider value={contextValue}>
      {children}
      <dialog
        className="sponsor-dialog"
        ref={dialog}
        aria-label={dialogTitle}
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current?.close()
        }}
        onClose={() => {
          setExpanded(false)
          opener.current?.focus()
        }}
      >
        <header>
          <strong>{dialogTitle}</strong>
          <button
            type="button"
            aria-label={t('sponsor.dialog.closeAria')}
            onClick={() => dialog.current?.close()}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="sponsor-dialog__channel" aria-label={t('sponsor.dialog.channelAria')}>
          {(Object.keys(cnSponsorChannels) as CnSponsorChannel[]).map((option) => (
            <button
              key={option}
              type="button"
              className={channel === option ? 'is-selected' : undefined}
              aria-pressed={channel === option}
              onClick={() => setChannel(option)}
            >
              {paymentLabel(option, english)}
            </button>
          ))}
        </div>
        <Amounts compact />
        <QrImage channel={channel} amount={amount} />
        <p role="status">{amountHint(amount, channel, english)}</p>
        <small>{t('sponsor.dialog.note')}</small>
      </dialog>
    </SponsorContext.Provider>
  )
}

function GlobalPaymentCards() {
  const { t } = useI18n()
  const { patreonUrl, openDialog } = useSponsor()

  return (
    <div
      className="sponsor-support__cards"
      role="group"
      aria-label={t('sponsor.dialog.channelAria')}
    >
      {patreonUrl ? (
        <a
          className="sponsor-support__card sponsor-payment sponsor-payment--patreon"
          href={patreonUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('sponsor.global.ctaPatreon')}
        >
          <span className="sponsor-payment__art" aria-hidden="true">
            <Heart size={22} strokeWidth={2} />
          </span>
          <span>{t('sponsor.global.ctaPatreonShort')}</span>
        </a>
      ) : (
        <span className="sponsor-payment__status" role="status">
          {t('sponsor.global.comingSoonBadge')}
        </span>
      )}
      <button
        className="sponsor-support__card sponsor-payment"
        type="button"
        aria-label={t('sponsor.global.cnFallbackLink')}
        onClick={(event) => openDialog('alipay', event.currentTarget)}
      >
        <span className="sponsor-payment__art" aria-hidden="true">
          <QrCode size={23} strokeWidth={1.8} />
        </span>
        <span>{t('sponsor.global.cnFallbackShort')}</span>
      </button>
    </div>
  )
}

export function SponsorSupport() {
  const { locale, t } = useI18n()
  const { amount, patreonUrl, globalTiers, openDialog } = useSponsor()
  const label = cnSponsorAmounts.find((option) => option.value === amount)?.label ?? ''
  const english = locale === 'en'

  return (
    <section
      className="sponsor-support sponsor-support--home"
      aria-label={t('sponsor.region.homeAria')}
    >
      <div className="sponsor-support__heading">
        <strong>{t(english ? 'sponsor.global.title' : 'sponsor.home.title')}</strong>
        <div className="sponsor-support__byline">
          <span>{t(english ? 'sponsor.global.subtitle' : 'sponsor.home.subtitle')}</span>
          <a href={`/sponsor/thanks.html?lang=${locale}`}>{t('sponsor.home.thanks')}</a>
        </div>
      </div>
      <div className="sponsor-support__body">
        <div className="sponsor-support__amounts">
          {english ? (
            <ul
              className="sponsor-amounts sponsor-global__tiers"
              aria-label={t('sponsor.dialog.amountAria')}
            >
              {globalTiers.map((tier) => (
                <li className={`sponsor-tier sponsor-tier--${tier.id}`} key={tier.id}>
                  <strong>{tier.price}</strong>
                  <span>{tier.label}</span>
                </li>
              ))}
            </ul>
          ) : (
            <>
              <Amounts />
              <div className="sponsor-cross-links" data-free={amount === 'free'}>
                <p role="status">
                  <span className="sponsor-full">
                    {amount === 'free'
                      ? t('sponsor.home.freeHint')
                      : t('sponsor.home.fixedHint', { label })}
                  </span>
                  <span className="sponsor-short">{label}</span>
                </p>
                {patreonUrl && (
                  <a
                    className="sponsor-cross-link"
                    href={patreonUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t('sponsor.home.overseasLink')}
                  >
                    <Heart size={12} strokeWidth={2} aria-hidden="true" />
                    <span className="sponsor-full">{t('sponsor.home.overseasLink')}</span>
                    <span className="sponsor-short">Patreon</span>
                  </a>
                )}
              </div>
            </>
          )}
        </div>
        {english ? (
          <GlobalPaymentCards />
        ) : (
          <div className="sponsor-support__cards" aria-label={t('sponsor.dialog.channelAria')}>
            {(Object.keys(cnSponsorChannels) as CnSponsorChannel[]).map((channel) => (
              <button
                className="sponsor-support__card"
                key={channel}
                type="button"
                onClick={(event) => openDialog(channel, event.currentTarget)}
                aria-label={`放大${cnSponsorChannels[channel].label}${amount !== 'free' ? ` ¥${amount}` : ''}收款码`}
              >
                <QrImage channel={channel} amount={amount} />
                <span>
                  {cnSponsorChannels[channel].label}
                  {amount !== 'free' ? ` ¥${amount}` : ''}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export function SponsorRail() {
  const { locale, t } = useI18n()
  const { channel, setChannel, amount, patreonUrl, openDialog } = useSponsor()

  const [railPayment, setRailPayment] = useState<'patreon' | 'china'>('patreon')
  if (locale === 'en') {
    const showPatreon = Boolean(patreonUrl) && railPayment === 'patreon'
    const paymentArt = (
      <span className="sponsor-qr sponsor-payment__art" aria-hidden="true">
        {showPatreon ? <Heart size={21} strokeWidth={2} /> : <QrCode size={22} strokeWidth={1.8} />}
      </span>
    )
    const caption = <small>{t('sponsor.rail.subtitle')}</small>
    return (
      <section className="sponsor-rail" aria-label={t('sponsor.region.railAria')}>
        <div
          className="sponsor-rail__channels"
          role="group"
          aria-label={t('sponsor.dialog.channelAria')}
        >
          <button
            type="button"
            className={showPatreon ? 'is-selected' : undefined}
            aria-pressed={showPatreon}
            disabled={!patreonUrl}
            title={!patreonUrl ? t('sponsor.global.comingSoonBadge') : undefined}
            onClick={() => setRailPayment('patreon')}
          >
            {t('sponsor.global.ctaPatreonShort')}
          </button>
          <button
            type="button"
            className={showPatreon ? undefined : 'is-selected'}
            aria-pressed={!showPatreon}
            onClick={() => setRailPayment('china')}
          >
            {t('sponsor.global.cnFallbackShort')}
          </button>
        </div>
        {showPatreon && patreonUrl ? (
          <a
            className="sponsor-rail__qr sponsor-payment sponsor-payment--patreon"
            href={patreonUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t('sponsor.global.ctaPatreon')}
          >
            {paymentArt}
            {caption}
          </a>
        ) : (
          <button
            type="button"
            className="sponsor-rail__qr"
            aria-label={t('sponsor.global.cnFallbackLink')}
            onClick={(event) => openDialog('alipay', event.currentTarget)}
          >
            {paymentArt}
            {caption}
          </button>
        )}
      </section>
    )
  }

  return (
    <section className="sponsor-rail" aria-label={t('sponsor.region.railAria')}>
      <div
        className="sponsor-rail__channels"
        role="group"
        aria-label={t('sponsor.dialog.channelAria')}
      >
        {(Object.keys(cnSponsorChannels) as CnSponsorChannel[]).map((option) => (
          <button
            key={option}
            type="button"
            className={channel === option ? 'is-selected' : undefined}
            aria-pressed={channel === option}
            onClick={() => setChannel(option)}
          >
            {cnSponsorChannels[option].label}
          </button>
        ))}
      </div>
      <button
        className="sponsor-rail__qr"
        type="button"
        onClick={(event) => openDialog(channel, event.currentTarget)}
        aria-label={`放大${cnSponsorChannels[channel].label}${amount !== 'free' ? ` ¥${amount}` : ''}收款码`}
      >
        <QrImage channel={channel} amount={amount} />
        <small>
          {amount === 'free' ? '随心支持' : `${cnSponsorChannels[channel].label} ¥${amount}`} ·
          点击放大
        </small>
      </button>
      {patreonUrl && (
        <a
          className="sponsor-rail__overseas"
          href={patreonUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('sponsor.home.overseasLink')}
        >
          <Heart size={12} strokeWidth={2} aria-hidden="true" />
          <span>{t('sponsor.home.overseasLink')}</span>
        </a>
      )}
    </section>
  )
}
