import { useCallback, useMemo } from 'react'
import { DEFAULT_APP } from '@/constants'
import type { ConfigGateApi, ConfigGateFormValues, MonitorClientConfig } from '@/types'

/** 配置表单钩子：初始值归一化与提交时的去空格处理。 */
export function useConfigGate(
  initial: MonitorClientConfig,
  onSubmit: (config: MonitorClientConfig) => void,
): ConfigGateApi {
  const initialValues = useMemo<ConfigGateFormValues>(
    () => ({
      baseUrl: initial.baseUrl,
      app: initial.app ?? DEFAULT_APP,
    }),
    [initial],
  )

  const submit = useCallback(
    (values: ConfigGateFormValues) => {
      onSubmit({
        baseUrl: values.baseUrl.trim(),
        app: values.app?.trim() ?? '',
      })
    },
    [onSubmit],
  )

  return { initialValues, submit }
}
