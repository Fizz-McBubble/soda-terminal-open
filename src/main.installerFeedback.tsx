import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { consumeInstallerFeedbackFragment } from './assetQuickRead/installerFeedback'
import { bootstrapPublicApp } from './main.publicBootstrap'
import { showStartupRecovery } from './startupRecovery'

export function mountInstallerFeedbackIfRequested(): boolean {
  if (!/^\/installer-feedback\/?$/.test(window.location.pathname)) return false
  // Strip and validate the fragment synchronously. A retry keeps only the sanitized report.
  const restoreLastReceipt = !window.location.hash
  const report = consumeInstallerFeedbackFragment()
  bootstrapPublicApp(
    async () => {
      const { InstallerFeedbackPage } = await import('./pages/InstallerFeedbackPage')
      return {
        default: () => (
          <InstallerFeedbackPage initialReport={report} restoreLastReceipt={restoreLastReceipt} />
        ),
      }
    },
    {
      onRecovery: showStartupRecovery,
      mountApp: (Feedback) => {
        createRoot(document.getElementById('root')!).render(
          <StrictMode>
            <Feedback />
          </StrictMode>,
        )
      },
    },
  )
  return true
}
