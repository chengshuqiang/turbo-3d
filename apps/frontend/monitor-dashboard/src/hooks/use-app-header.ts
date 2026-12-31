import { useCallback, useEffect, useState } from 'react'
import type { AppHeaderState } from '@/types'

/** 顶部栏钩子：应用名草稿（回车/失焦生效）。 */
export function useAppHeader(app: string, onAppChange: (app: string) => void): AppHeaderState {
  const [draftApp, setDraftApp] = useState(app)

  useEffect(() => {
    setDraftApp(app)
  }, [app])

  const commitApp = useCallback(() => {
    onAppChange(draftApp.trim())
  }, [draftApp, onAppChange])

  return { draftApp, setDraftApp, commitApp }
}
