import { useEffect, useState, type ReactNode } from 'react'
import { createSessions, Sessions } from './useInstallerSession'
// Navigation only detaches the view. The app owns both independent transfers.
export function InstallerSessions({ children }: { children: ReactNode }) {
  const [sessions] = useState(createSessions)
  useEffect(
    () => () => {
      sessions.scanner.dispose()
      sessions.quick.dispose()
    },
    [sessions],
  )
  return <Sessions.Provider value={sessions}>{children}</Sessions.Provider>
}
