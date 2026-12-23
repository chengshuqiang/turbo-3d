/**
 * 首页场景库页面专属类型。
 */

import type { ComputedRef, Ref } from 'vue'
import type { ProjectSummary, ProjectTemplateId } from '@3d-studio/shared'

/** 场景库卡片上的动作集合；卡片组件只透传事件，不直接调用接口。 */
export interface SceneGalleryApi {
  projects: Ref<ProjectSummary[]>
  total: Ref<number>
  page: Ref<number>
  pageSize: Ref<number>
  isLoading: Ref<boolean>
  error: Ref<string | null>
  /** 正在删除的场景 ID，用于卡片按钮的 loading 态。 */
  deletingId: Ref<string | null>
  /** 正在切换可见性的场景 ID。 */
  updatingId: Ref<string | null>
  userEmail: ComputedRef<string>
  refresh: () => Promise<void>
  changePage: (nextPage: number, nextPageSize: number) => Promise<void>
  openScene: (project: ProjectSummary) => Promise<void>
  createScene: (templateId: ProjectTemplateId) => Promise<void>
  toggleVisibility: (project: ProjectSummary) => Promise<void>
  removeScene: (project: ProjectSummary) => Promise<void>
  logout: () => Promise<void>
}
