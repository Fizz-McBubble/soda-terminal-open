import tokens from './styles/tokens.css?inline'
import motion from './styles/motion.css?inline'
import base from './styles/base.css?inline'
import { bootstrapPublicApp } from './main.publicBootstrap'
import { mountInstallerFeedbackIfRequested } from './main.installerFeedback'
import { mountBackupReaderIfRequested } from './main.backupReader'
import { bindPageRelease } from './offline/browserRelease'

// A render-blocking index stylesheet can leave even the HTML startup status
// unpainted on a slow connection. Keep these small shared rules with the entry.
// Each route's large stylesheet still loads separately, before that view mounts.
const foundations = document.createElement('style')
foundations.textContent = [tokens, motion, base].join('\n')
document.head.append(foundations)

bindPageRelease(import.meta.env.VITE_SODA_RELEASE_ID)
// A shared start link must not navigate a second time through the old worker.
if (window.location.pathname === '/_soda/start')
  window.history.replaceState(window.history.state, '', '/')

if (!mountInstallerFeedbackIfRequested() && !mountBackupReaderIfRequested()) {
  bootstrapPublicApp(() => import('./AppCommunity'))
  const pathname = window.location.pathname
  const route = pathname.replace(/\/+$/, '')
  // Start the dashboard alongside the shell. The router remains the sole owner of
  // loading errors and renders the character scene only once, after account readiness.
  if (!route) {
    void import('./pages/DashboardPage').catch(() => undefined)
    // Start fetching the required manifest with the shell. Database initialization
    // still owns validation errors, migration and all writes.
    void import('./gameDataPacks/repositoryInitialization').catch(() => undefined)
  }
  if (
    route === '/loadouts/team' ||
    route === '/warehouse/discs' ||
    /^\/development(?:\/[^/]+)?$/.test(route)
  ) {
    void import('./application/publicBrowserCalculationClient')
      .then(({ preparePublicCalculationForInitialRoute }) =>
        preparePublicCalculationForInitialRoute(pathname),
      )
      .catch(() => {
        // The route still starts the Worker normally if early preparation fails.
      })
  }
}
