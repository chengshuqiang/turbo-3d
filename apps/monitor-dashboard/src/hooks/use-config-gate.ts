import { useCallback, useMemo } from 'react'
import { DEFAULT_APP, DEFAULT_BASE_URL, DEFAULT_QUERY_TOKEN } from '../constants'
import type { ConfigGateApi, ConfigGateFormValues, MonitorClientConfig } from '../types'

/** 配置表单钩子：初始值归一化与提交时的去空格处理。 */
export function useConfigGate(
  initial: MonitorClientConfig | null | undefined,
  onSubmit: (config: MonitorClientConfig) => void,
): ConfigGateApi {
  const initialValues = useMemo<ConfigGateFormValues>(
    () => ({
      baseUrl: initial?.baseUrl ?? DEFAULT_BASE_URL,
      token: initial?.token ?? DEFAULT_QUERY_TOKEN,
      app: initial?.app ?? DEFAULT_APP,
    }),
    [initial],
  )

  const submit = useCallback(
    (values: ConfigGateFormValues) => {
      onSubmit({
        baseUrl: values.baseUrl.trim(),
        token: values.token.trim(),
        app: values.app?.trim() ?? '',
      })
    },
    [onSubmit],
  )

  return { initialValues, submit }
}
