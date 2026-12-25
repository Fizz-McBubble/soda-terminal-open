import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useI18n } from '../i18n/core'
import {
  setUsageStatisticsAllowed,
  usageStatistics,
  usageStatisticsPreferenceEvent,
} from './client'

export function UsageStatistics() {
  const { pathname } = useLocation()
  useEffect(() => {
    usageStatistics.page(pathname)
  }, [pathname])
  useEffect(() => {
    // Also guard browsers without visibility entries on the performance timeline.
    let backgrounded = document.hidden
    const onVisibilityChange = () => {
      backgrounded ||= document.hidden
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    const frame = requestAnimationFrame(() => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      if (!backgrounded && !document.hidden) usageStatistics.startup()
    })
    const preferenceChange = () => {
      if (!usageStatistics.allowed()) usageStatistics.suspend()
    }
    window.addEventListener('storage', preferenceChange)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('storage', preferenceChange)
    }
  }, [])
  return null
}

export function UsageStatisticsPreference() {
  const { t } = useI18n()
  const [enabled, setEnabled] = useState(usageStatistics.allowed)
  useEffect(() => {
    const refresh = () => setEnabled(usageStatistics.allowed())
    window.addEventListener(usageStatisticsPreferenceEvent, refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener(usageStatisticsPreferenceEvent, refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])
  if (!usageStatistics.configured()) return null
  return (
    <div className="help-privacy__usage">
      <p>{t('help.usage.desc')}</p>
      <label>
        <input
          type="checkbox"
          checked={enabled}
          disabled={usageStatistics.privacyBlocked()}
          onChange={(event) => setUsageStatisticsAllowed(event.target.checked)}
        />
        {t('help.usage.allow')}
      </label>
      {usageStatistics.privacyBlocked() && <p>{t('help.usage.privacyBlocked')}</p>}
    </div>
  )
}
