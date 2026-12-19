import { Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'
import { discordInviteUrl } from '../releaseInfo'

const publicBuild = import.meta.env.VITE_SODA_PUBLIC_BUILD === 'true'

type RailFooterProps = {
  systemStatus: 'ready' | 'loading' | 'error'
  openCommandPalette: () => void
  closeSidebar: () => void
  onHelpIntent?: () => void
}

export function F5RailFooter({
  systemStatus,
  openCommandPalette,
  closeSidebar,
  onHelpIntent,
}: RailFooterProps) {
  const { locale, t } = useI18n()
  return (
    <div className="f5v-rail-footer">
      <button
        type="button"
        className="f5v-cmdk-bar"
        onClick={openCommandPalette}
        aria-keyshortcuts="Control+K Meta+K"
        aria-label={locale === 'en' ? 'Quick Jump (Ctrl+K)' : '快速跳转（Ctrl+K）'}
      >
        <Search className="f5v-cmdk-bar__icon" size={13} aria-hidden="true" />
        <span className="f5v-cmdk-bar__label">{locale === 'en' ? 'Quick jump…' : '快速跳转…'}</span>
        <span className="f5v-cmdk-bar__keys" aria-hidden="true">
          <kbd>Ctrl</kbd>
          <kbd>K</kbd>
        </span>
      </button>
      {locale === 'en' && (
        <a
          className="f5v-help-link f5v-discord-link"
          href={discordInviteUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Join Discord <span aria-hidden="true">↗</span>
        </a>
      )}
      <div className="f5v-local-status">
        <div className="f5v-local-status__top">
          <span className="f5v-local-status__title" aria-live="polite">
            <i
              className={`f5v-local-status__dot${systemStatus === 'error' ? ' is-error' : ''}`}
              aria-hidden="true"
            />
            <strong>
              {systemStatus === 'error'
                ? t('shell.status.errorTitle')
                : publicBuild
                  ? t('shell.status.publicTitle')
                  : t('shell.status.localTitle')}
            </strong>
          </span>
          <Link
            className="f5v-help-link"
            to="/system/help"
            onClick={closeSidebar}
            onPointerEnter={onHelpIntent}
            onFocus={onHelpIntent}
          >
            {t('shell.helpAndPrivacy')}
          </Link>
        </div>
        <small className="f5v-local-status__desc" aria-live="polite">
          {systemStatus === 'error'
            ? t('shell.status.errorDesc')
            : systemStatus === 'loading'
              ? t('shell.status.loadingDesc')
              : publicBuild
                ? t('shell.status.publicDesc')
                : t('shell.status.localDesc')}
        </small>
      </div>
    </div>
  )
}
