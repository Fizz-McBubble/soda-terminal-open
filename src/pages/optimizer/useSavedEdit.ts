import { createContext, useContext } from 'react'

export const EditContext = createContext<{
  id: string
  active: boolean
  set: (active: boolean) => void
  path: string
} | null>(null)
export const useSavedEdit = () => useContext(EditContext)
