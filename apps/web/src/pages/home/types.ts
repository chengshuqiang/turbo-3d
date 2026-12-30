/**
 * 首页「我的场景」页面专属类型。
 */

import type { Ref } from 'vue'
import type { ProjectSummary } from '@3d-studio/shared'
import type { SceneGalleryApi } from '@/types'

/** 首页在公共列表能力之外增加的编辑操作。 */
export interface HomeGalleryApi extends SceneGalleryApi {
  /** 正在删除的场景 ID，用于卡片按钮的 loading 态。 */
  deletingId: Ref<string | null>
  /** 正在切换可见性的场景 ID。 */
  updatingId: Ref<string | null>
  toggleVisibility: (project: ProjectSummary) => Promise<void>
  removeScene: (project: ProjectSummary) => Promise<void>
}
