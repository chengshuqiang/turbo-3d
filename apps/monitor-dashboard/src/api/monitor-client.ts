import type { ApiResponse } from '@3d-studio/shared'
import { EVENT_CATEGORIES, QUERY_PAGE_LIMIT } from '@/constants'
import type {
  ErrorPayload,
  EventQueryResult,
  MonitorAggregateResult,
  MonitorCategory,
  MonitorClientConfig,
  MonitorEvent,
  MonitorQueryRange,
  MonitorSource,
} from '@/types'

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

async function readErrorPayload(response: Response): Promise<ErrorPayload> {
  try {
    return (await response.json()) as ErrorPayload
  } catch {
    return {}
  }
}

function buildEndpoint(config: MonitorClientConfig, pathname: string): URL {
  return new URL(`${config.baseUrl.replace(/\/+$/, '')}${pathname}`)
}

/** 统一的只读查询请求：Bearer 鉴权失败与网络异常都转成带提示的领域错误。 */
async function requestJson(config: MonitorClientConfig, endpoint: URL): Promise<unknown> {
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
      String(payload.code ?? 'UNKNOWN'),
      payload.msg ?? `查询失败（HTTP ${response.status}）`,
    )
  }
  const body = (await response.json()) as ApiResponse<unknown>
  return body.data
}

export async function queryEvents(
  config: MonitorClientConfig,
  query: MonitorQueryRange & {
    category: MonitorCategory
    source?: MonitorSource
    limit?: number
  },
): Promise<EventQueryResult> {
  const endpoint = buildEndpoint(config, '/api/v1/events')
  endpoint.searchParams.set('from', query.from)
  endpoint.searchParams.set('to', query.to)
  endpoint.searchParams.set('category', query.category)
  endpoint.searchParams.set('limit', String(query.limit ?? QUERY_PAGE_LIMIT))
  if (query.source) endpoint.searchParams.set('source', query.source)
  if (config.app) endpoint.searchParams.set('app', config.app)

  return (await requestJson(config, endpoint)) as EventQueryResult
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

/** 服务端聚合：趋势与多维分布由 monitor-api 计算，大屏不再自行遍历原始事件。 */
export async function queryAggregate(
  config: MonitorClientConfig,
  range: MonitorQueryRange,
): Promise<MonitorAggregateResult> {
  const endpoint = buildEndpoint(config, '/api/v1/aggregate')
  endpoint.searchParams.set('from', range.from)
  endpoint.searchParams.set('to', range.to)
  endpoint.searchParams.set('bucket', 'day')
  if (config.app) endpoint.searchParams.set('app', config.app)

  return (await requestJson(config, endpoint)) as MonitorAggregateResult
}
