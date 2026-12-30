import { ref } from 'vue'
import { ElMessageBox } from 'element-plus'
import type { ProjectSummary } from '@3d-studio/shared'
import { deleteProject, updateProject } from '@/api/project-api'
import { describeError } from '@/api/errors'
import { useSceneGallery } from '@/composables/use-scene-gallery'
import { MESSAGE_DELETE_SUCCESS, SCENE_SCOPE_OWN } from '@/constant'
import { showError, showSuccess } from '@/utils/notice'
import { MESSAGE_VISIBILITY_PRIVATE, MESSAGE_VISIBILITY_PUBLIC } from '@/pages/home/constant'
import type { HomeGalleryApi } from '@/pages/home/types'

/**
 * 首页钩子：在公共场景列表能力（只查自己的项目）之上，
 * 补充可见性切换与删除等编辑操作。
 */
export function useHomeGallery(): HomeGalleryApi {
  const gallery = useSceneGallery(SCENE_SCOPE_OWN)
  const deletingId = ref<string | null>(null)
  const updatingId = ref<string | null>(null)

  async function toggleVisibility(project: ProjectSummary): Promise<void> {
    const nextVisibility = project.visibility === 'public' ? 'private' : 'public'
    updatingId.value = project.id
    try {
      await updateProject(project.id, { visibility: nextVisibility })
      showSuccess(
        nextVisibility === 'public' ? MESSAGE_VISIBILITY_PUBLIC : MESSAGE_VISIBILITY_PRIVATE,
      )
      await gallery.refresh()
    } catch (updateError) {
      showError(describeError(updateError))
    } finally {
      updatingId.value = null
    }
  }

  async function removeScene(project: ProjectSummary): Promise<void> {
    try {
      await ElMessageBox.confirm(
        `确定删除场景「${project.name}」吗？该操作不可撤销。`,
        '删除场景',
        {
          type: 'warning',
          confirmButtonText: '删除',
          cancelButtonText: '取消',
          confirmButtonClass: 'el-button--danger',
        },
      )
    } catch {
      return
    }

    deletingId.value = project.id
    try {
      await deleteProject(project.id)
      showSuccess(MESSAGE_DELETE_SUCCESS)
      await gallery.refresh()
    } catch (deleteError) {
      showError(describeError(deleteError))
    } finally {
      deletingId.value = null
    }
  }

  return { ...gallery, deletingId, updatingId, toggleVisibility, removeScene }
}
