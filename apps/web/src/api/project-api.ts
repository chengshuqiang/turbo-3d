import { API_PREFIX } from '@3d-studio/shared'
import type {
  CreateProjectInput,
  Project,
  ProjectListResponse,
  UpdateProjectInput,
} from '@3d-studio/shared'
import type { ProjectListQuery } from '../types'
import { httpClient } from './http'

const PROJECTS_PATH = `${API_PREFIX}/projects`

/** 分页查询项目列表（按更新时间倒序）。 */
export async function fetchProjectList(query: ProjectListQuery): Promise<ProjectListResponse> {
  const { data } = await httpClient.get<ProjectListResponse>(PROJECTS_PATH, {
    params: { limit: query.limit, offset: query.offset },
  })
  return data
}

/** 读取单个项目的完整场景。 */
export async function fetchProject(projectId: string): Promise<Project> {
  const { data } = await httpClient.get<Project>(`${PROJECTS_PATH}/${projectId}`)
  return data
}

/** 创建项目。 */
export async function createProject(input: CreateProjectInput): Promise<Project> {
  const { data } = await httpClient.post<Project>(PROJECTS_PATH, input)
  return data
}

/** 全量更新项目（服务端按“传入字段覆盖”处理）。 */
export async function updateProject(
  projectId: string,
  input: UpdateProjectInput,
): Promise<Project> {
  const { data } = await httpClient.put<Project>(`${PROJECTS_PATH}/${projectId}`, input)
  return data
}

/** 删除项目。成功时后端返回 204，无响应体。 */
export async function deleteProject(projectId: string): Promise<void> {
  await httpClient.delete(`${PROJECTS_PATH}/${projectId}`)
}
