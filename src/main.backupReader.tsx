import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { bootstrapPublicApp } from './main.publicBootstrap'

// Decide once per document. Rotation, the soft keyboard and zoom must keep an opened file alive.
export function mountBackupReaderIfRequested() {
  const { pathname, search, hash } = window.location
  if (pathname !== '/' || hash) return false
  const view = new URLSearchParams(search).get('view')
  if (
    view !== 'backup' &&
    (view ||
      !window.matchMedia?.('(max-width: 600px), (pointer: coarse) and (max-width: 1366px)').matches)
  )
    return false
  bootstrapPublicApp(() => import('./features/backupReader/BackupReader'), {
    preloadHero: false,
    mountApp(Reader) {
      createRoot(document.getElementById('root')!).render(
        <StrictMode>
          <Reader />
        </StrictMode>,
      )
    },
  })
  return true
}
