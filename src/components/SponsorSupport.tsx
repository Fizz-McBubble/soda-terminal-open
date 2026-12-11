import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Download, ExternalLink, Heart, Sparkles, X } from 'lucide-react'
import { useI18n } from '../i18n'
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

function supporterPassUrlForAmount(amount: CnSponsorAmount, english = false): string {
  const tier = amount === '100' ? 'obsidian' : amount === '20' || amount === '50' ? 'soda' : 'paper'
  return `${cnSupporterPassUrl}?tier=${tier}${english ? '&lang=en' : ''}`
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
  return (
    <span className="sponsor-qr" aria-hidden="true">
      <img
        src={qrImage(channel, amount)}
        alt=""
        draggable="false"
        loading="lazy"
        decoding="async"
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

  const openDialog = (nextChannel: CnSponsorChannel, trigger: HTMLElement) => {
    opener.current = trigger
    setChannel(nextChannel)
    setExpanded(true)
  }

  const setAmount = (nextAmount: CnSponsorAmount) => {
    updateAmount(nextAmount)
  }

  const english = locale === 'en'
  const dialogTitle = english ? t('sponsor.dialog.titleCnFallback') : t('sponsor.dialog.title')
  const passUrl = supporterPassUrlForAmount(amount, english)

  return (
    <SponsorContext.Provider
      value={{
        channel,
        amount,
        patreonUrl: globalConfig.patreonUrl,
        globalTiers: globalConfig.tiers,
        setChannel,
        setAmount,
        openDialog,
      }}
    >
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
        <div className="sponsor-dialog__keepsake">
          <a
            className="sponsor-dialog__pass-open"
            href={passUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Sparkles size={13} aria-hidden="true" />
            <span>{t('sponsor.dialog.passCta')}</span>
          </a>
          <a
            className="sponsor-dialog__pass-download"
            href={`${passUrl}#btn-save-sealed`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Download size={12} aria-hidden="true" />
            <span>{t('sponsor.dialog.passDownload')}</span>
          </a>
        </div>
      </dialog>
    </SponsorContext.Provider>
  )
}

export function SponsorSupport() {
  const { locale, t } = useI18n()
  const { amount, patreonUrl, globalTiers, openDialog } = useSponsor()

  if (locale === 'en') {
    return (
      <section
        className="sponsor-support sponsor-support--home sponsor-support--global"
        aria-label={t('sponsor.region.homeAria')}
      >
        <div className="sponsor-support__heading">
          <strong>{t('sponsor.global.title')}</strong>
          <div className="sponsor-support__byline">
            <span>{t('sponsor.global.subtitle')}</span>
            <a href="/sponsor/thanks.html?lang=en">{t('sponsor.home.thanks')}</a>
          </div>
        </div>
        <div className="sponsor-global__body">
          <ul className="sponsor-global__tiers" aria-label={t('sponsor.dialog.amountAria')}>
            {globalTiers.map((tier) => (
              <li key={tier.id}>
                <span className="sponsor-global__price">{tier.price}</span>
                <span>{tier.label}</span>
              </li>
            ))}
          </ul>
          <div className="sponsor-global__actions">
            {patreonUrl ? (
              <a
                className="sponsor-global__cta"
                href={patreonUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Heart size={14} aria-hidden="true" />
                <span>{t('sponsor.global.ctaPatreon')}</span>
                <ExternalLink size={13} aria-hidden="true" />
              </a>
            ) : (
              <div className="sponsor-global__availability">
                <span className="sponsor-global__status" role="status">
                  {t('sponsor.global.comingSoonBadge')}
                </span>
                <p>{t('sponsor.global.comingSoonHint')}</p>
              </div>
            )}
            <button
              type="button"
              className="sponsor-global__secondary"
              onClick={(event) => openDialog('alipay', event.currentTarget)}
            >
              {t('sponsor.global.cnFallbackLink')}
            </button>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section
      className="sponsor-support sponsor-support--home"
      aria-label={t('sponsor.region.homeAria')}
    >
      <div className="sponsor-support__heading">
        <strong>{t('sponsor.home.title')}</strong>
        <div className="sponsor-support__byline">
          <span>{t('sponsor.home.subtitle')}</span>
          <a href="/sponsor/thanks.html?lang=zh-CN">{t('sponsor.home.thanks')}</a>
        </div>
      </div>
      <div className="sponsor-support__body">
        <div className="sponsor-support__amounts">
          <Amounts />
          <p role="status">
            {amount === 'free'
              ? t('sponsor.home.freeHint')
              : t('sponsor.home.fixedHint', {
                  label: cnSponsorAmounts.find((option) => option.value === amount)?.label ?? '',
                })}
          </p>
          <div className="sponsor-cross-links">
            <a
              className="sponsor-cross-link sponsor-cross-link--inline"
              href={supporterPassUrlForAmount(amount)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Sparkles size={11} aria-hidden="true" />
              <span>{t('sponsor.home.passLink')}</span>
            </a>
            {patreonUrl ? (
              <a
                className="sponsor-cross-link sponsor-cross-link--inline"
                href={patreonUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>{t('sponsor.home.overseasLink')}</span>
                <ExternalLink size={11} aria-hidden="true" />
              </a>
            ) : null}
          </div>
        </div>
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
      </div>
    </section>
  )
}

export function SponsorRail() {
  const { locale, t } = useI18n()
  const { channel, setChannel, amount, patreonUrl, openDialog } = useSponsor()

  if (locale === 'en') {
    return (
      <section
        className="sponsor-rail sponsor-rail--global"
        aria-label={t('sponsor.region.railAria')}
      >
        <div className="sponsor-rail__global-head">
          <strong>{t('sponsor.rail.title')}</strong>
          <small>{t('sponsor.rail.subtitle')}</small>
        </div>
        <div className="sponsor-rail__global-actions">
          {patreonUrl ? (
            <a
              className="sponsor-rail__patreon"
              href={patreonUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Heart size={13} aria-hidden="true" />
              <span>{t('sponsor.global.ctaPatreonShort')}</span>
              <ExternalLink size={12} aria-hidden="true" />
            </a>
          ) : (
            <span className="sponsor-rail__soon" role="status">
              {t('sponsor.global.comingSoonBadge')}
            </span>
          )}
          <button
            type="button"
            className="sponsor-global__secondary"
            onClick={(event) => openDialog('alipay', event.currentTarget)}
          >
            {t('sponsor.global.cnFallbackShort')}
          </button>
        </div>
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
    </section>
  )
}
