import { useEffect, useRef } from 'react'

export function useBackupLocation() {
  const openerRef = useRef<HTMLButtonElement>(null)
  const backupSectionRef = useRef<HTMLElement>(null)
  useEffect(() => {
    const locateBackup = () => {
      if (window.location.hash !== '#restore-backup' || document.querySelector('dialog[open]'))
        return
      backupSectionRef.current?.scrollIntoView({ block: 'start' })
      openerRef.current?.focus({ preventScroll: true })
    }
    const frame = window.requestAnimationFrame(locateBackup)
    window.addEventListener('hashchange', locateBackup)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('hashchange', locateBackup)
    }
  }, [])
  return { backupSectionRef, openerRef }
}
