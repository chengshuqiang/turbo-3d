import { EVENTS_API_PATH } from './constants.ts'
import type { MonitorEvent } from '@3d-studio/shared'

/** 上报响应：非 2xx 或网络异常返回 false，由队列负责回填。 */
export async function postEvents(
  fetchImpl: typeof fetch,
  baseUrl: string,
  events: MonitorEvent[],
): Promise<boolean> {
  const endpoint = `${baseUrl.replace(/\/+$/, '')}${EVENTS_API_PATH}`
  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events }),
      keepalive: true,
    })
    return response.ok
  } catch {
    return false
  }
}
