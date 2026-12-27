import './DiscWorkspaceModeSwitch.css'
import { useI18n } from '../i18n'
import { preloadPlayerRoute } from '../routes/preloadPlayerRoute'

export function DiscWorkspaceModeSwitch({
  mode,
  onNavigate,
}: {
  mode: 'inventory' | 'analysis'
  onNavigate: (path: '/assets/discs' | '/warehouse/discs') => void
}) {
  const { t } = useI18n()
  return (
    <nav className="disc-workspace-switch" aria-label={t('assets.discMode.aria')}>
      <button
        type="button"
        aria-current={mode === 'inventory' ? 'page' : undefined}
        onPointerEnter={() => preloadPlayerRoute('/assets/discs')}
        onFocus={() => preloadPlayerRoute('/assets/discs')}
        onClick={() => onNavigate('/assets/discs')}
      >
        {t('assets.discMode.inventory')}
      </button>
      <button
        type="button"
        aria-current={mode === 'analysis' ? 'page' : undefined}
        onPointerEnter={() => preloadPlayerRoute('/warehouse/discs')}
        onFocus={() => preloadPlayerRoute('/warehouse/discs')}
        onClick={() => onNavigate('/warehouse/discs')}
      >
        {t('assets.discMode.analysis')}
      </button>
    </nav>
  )
}
