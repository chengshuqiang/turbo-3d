import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { DEFAULT_PAGE_SIZE, DEFAULT_PROJECT_LIST_SCOPE } from '@3d-studio/shared'
import type { ProjectSummary } from '@3d-studio/shared'
import {
  createProject,
  deleteProject,
  duplicateProject,
  fetchProject,
  fetchProjectList,
  updateProject,
} from '@/api/project-api'
import { describeError } from '@/api/errors'
import {
  MESSAGE_DELETE_SUCCESS,
  MESSAGE_DISMISS_MS,
  MESSAGE_DUPLICATE_SUCCESS,
  MESSAGE_OPEN_SUCCESS,
  MESSAGE_SAVE_REQUIRED,
  MESSAGE_SAVE_SUCCESS,
} from '@/constant'
import type { ProjectLibraryApi, ProjectLibraryOptions } from '@/types'
import { FIRST_PAGE_INDEX as FIRST_PAGE } from '@/pages/workspace/constant'

function showSuccess(message: string): void {
  ElMessage({ type: 'success', message, duration: MESSAGE_DISMISS_MS })
}

function showError(message: string): void {
  ElMessage({ type: 'error', message, duration: MESSAGE_DISMISS_MS, showClose: true })
}

/**
 * 项目库钩子：封装列表分页、保存、打开、删除的异步流程与用户反馈。
 * 组件只需提供“当前场景快照”和结果回调，不直接调用 Axios。
 */
export function useProjectLibrary(options: ProjectLibraryOptions): ProjectLibraryApi {
  const projects = ref<ProjectSummary[]>([])
  const totalPage = ref(0)
  const page = ref(FIRST_PAGE)
  const pageSize = ref(DEFAULT_PAGE_SIZE)
  const isLoadingList = ref(false)
  const isSaving = ref(false)
  const isOpening = ref(false)
  const deletingId = ref<string | null>(null)
  const duplicatingId = ref<string | null>(null)
  const listError = ref<string | null>(null)

  async function refresh(): Promise<void> {
    isLoadingList.value = true
    listError.value = null
    const offset = (page.value - FIRST_PAGE) * pageSize.value

    try {
      // 工作区项目库只列自己的项目；他人公开场景在首页场景库查看。
      const response = await fetchProjectList({
        limit: pageSize.value,
        offset,
        scope: DEFAULT_PROJECT_LIST_SCOPE,
      })
      projects.value = response.list
      totalPage.value = response.page.totalPage

      // 删除最后一页的最后一项后，页码可能越界，自动回退到最后一页
      if (response.list.length === 0 && response.page.totalPage > 0 && page.value > FIRST_PAGE) {
        page.value = Math.max(FIRST_PAGE, response.page.totalPage)
        await refresh()
      }
    } catch (error) {
      listError.value = describeError(error)
      projects.value = []
      totalPage.value = 0
    } finally {
      isLoadingList.value = false
    }
  }

  async function changePage(nextPage: number, nextPageSize: number): Promise<void> {
    page.value = Math.max(FIRST_PAGE, nextPage)
    pageSize.value = nextPageSize
    await refresh()
  }

  async function save(): Promise<boolean> {
    const snapshot = options.buildSnapshot()
    if (snapshot.name.trim() === '') {
      ElMessage({ type: 'warning', message: MESSAGE_SAVE_REQUIRED, duration: MESSAGE_DISMISS_MS })
      return false
    }

    isSaving.value = true
    try {
      const projectId = options.getCurrentProjectId()
      const payload = {
        name: snapshot.name.trim(),
        description: snapshot.description,
        objects: snapshot.objects,
        groups: snapshot.groups,
        camera: snapshot.camera,
      }
      const saved = projectId
        ? await updateProject(projectId, payload)
        : await createProject(payload)

      options.onSaved(saved)
      showSuccess(MESSAGE_SAVE_SUCCESS)
      return true
    } catch (error) {
      showError(describeError(error))
      return false
    } finally {
      isSaving.value = false
    }
  }

  async function open(projectId: string): Promise<boolean> {
    isOpening.value = true
    try {
      const project = await fetchProject(projectId)
      options.onLoaded(project)
      showSuccess(MESSAGE_OPEN_SUCCESS)
      return true
    } catch (error) {
      showError(describeError(error))
      return false
    } finally {
      isOpening.value = false
    }
  }

  async function duplicate(projectId: string): Promise<void> {
    duplicatingId.value = projectId
    try {
      await duplicateProject(projectId)
      showSuccess(MESSAGE_DUPLICATE_SUCCESS)
      page.value = FIRST_PAGE
      await refresh()
    } catch (error) {
      showError(describeError(error))
    } finally {
      duplicatingId.value = null
    }
  }

  async function remove(projectId: string): Promise<void> {
    deletingId.value = projectId
    try {
      await deleteProject(projectId)
      options.onRemoved(projectId)
      showSuccess(MESSAGE_DELETE_SUCCESS)
      await refresh()
    } catch (error) {
      showError(describeError(error))
    } finally {
      deletingId.value = null
    }
  }

  return {
    projects,
    totalPage,
    page,
    pageSize,
    isLoadingList,
    isSaving,
    isOpening,
    deletingId,
    duplicatingId,
    listError,
    refresh,
    changePage,
    save,
    open,
    remove,
    duplicate,
  }
}
