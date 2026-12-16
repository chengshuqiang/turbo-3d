import { EVENT_CATEGORIES, QUERY_PAGE_LIMIT } from '../constants'
import type {
  EventQueryResult,
  MonitorCategory,
  MonitorClientConfig,
  MonitorEvent,
  MonitorQueryRange,
} from '../types'

export class MonitorRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'MonitorRequestError'
  }
}

interface ErrorPayload {
  error?: { code?: string; message?: string }
}

async function readErrorPayload(response: Response): Promise<ErrorPayload> {
  try {
    return (await response.json()) as ErrorPayload
  } catch {
    return {}
  }
}

export async function queryEvents(
  config: MonitorClientConfig,
  query: MonitorQueryRange & { category: MonitorCategory; limit?: number },
): Promise<EventQueryResult> {
  const endpoint = new URL(`${config.baseUrl.replace(/\/+$/, '')}/api/v1/events`)
  endpoint.searchParams.set('from', query.from)
  endpoint.searchParams.set('to', query.to)
  endpoint.searchParams.set('category', query.category)
  endpoint.searchParams.set('limit', String(query.limit ?? QUERY_PAGE_LIMIT))
  if (config.app) endpoint.searchParams.set('app', config.app)

  let response: Response
  try {
    response = await fetch(endpoint, {
      method: 'GET',
      credentials: 'omit',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${config.token}`,
      },
    })
  } catch {
    throw new MonitorRequestError(
      0,
      'NETWORK_ERROR',
      '无法连接 monitor-api：请确认服务已启动，且 MONITOR_CORS_ORIGINS 包含当前大屏来源',
    )
  }

  if (!response.ok) {
    const payload = await readErrorPayload(response)
    throw new MonitorRequestError(
      response.status,
      payload.error?.code ?? 'UNKNOWN',
      payload.error?.message ?? `查询失败（HTTP ${response.status}）`,
    )
  }

  return (await response.json()) as EventQueryResult
}

/** 分类并行查询后合并：monitor-api 的单次查询只支持一个 category。 */
export async function queryAllCategories(
  config: MonitorClientConfig,
  range: MonitorQueryRange,
): Promise<MonitorEvent[]> {
  const results = await Promise.all(
    EVENT_CATEGORIES.map((category) => queryEvents(config, { ...range, category })),
  )
  return results.flatMap((result) => result.events)
}
