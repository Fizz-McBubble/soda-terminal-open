import { useEffect } from 'react'
import { useI18n } from '../i18n'
import { focusScannerWorkspaceTarget } from './scannerWorkbenchNavigation'

export function ScannerWorkbenchNavigation() {
  const { t } = useI18n()
  useEffect(() => {
    const target = document.getElementById(window.location.hash.slice(1))
    if (target?.closest('.scanner-workbench')) focusScannerWorkspaceTarget(target)
  }, [])
  return (
    <>
      <h1 id="scanner-page-heading" className="scanner-workbench__page-heading">
        {t('scanner.pageHeading')}
      </h1>
    </>
  )
}
