import { useCallback, useEffect, useMemo, useState } from 'react'
import { formatDateTime } from '@3d-studio/utils'
import type { AppHeaderState } from '../types'

/** 顶部栏钩子：应用名草稿（回车/失焦生效）与渲染时的“更新于”时间。 */
export function useAppHeader(app: string, onAppChange: (app: string) => void): AppHeaderState {
  const [draftApp, setDraftApp] = useState(app)

  useEffect(() => {
    setDraftApp(app)
  }, [app])

  const commitApp = useCallback(() => {
    onAppChange(draftApp.trim())
  }, [draftApp, onAppChange])

  const updatedAtLabel = useMemo(() => formatDateTime(new Date().toISOString()), [])

  return { draftApp, setDraftApp, commitApp, updatedAtLabel }
}
