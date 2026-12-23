import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { DEFAULT_PAGE_SIZE } from '@3d-studio/shared'
import type { ProjectSummary, ProjectTemplateId } from '@3d-studio/shared'
import { deleteProject, fetchProjectList, updateProject } from '@/api/project-api'
import { describeError } from '@/api/errors'
import { useAuthStore } from '@/stores/use-auth-store'
import { useProjectStore } from '@/stores/use-project-store'
import { useUnsavedChangesConfirm } from '@/composables/use-unsaved-changes-confirm'
import { MESSAGE_DELETE_SUCCESS, MESSAGE_DISMISS_MS } from '@/constant'
import {
  EDITOR_TEMPLATE_QUERY_KEY,
  ROUTE_NAME_EDITOR,
  ROUTE_NAME_HOME,
  ROUTE_NAME_VIEWER,
} from '@/router/constant'
import {
  GALLERY_FIRST_PAGE,
  GALLERY_LIST_SCOPE,
  MESSAGE_VISIBILITY_PRIVATE,
  MESSAGE_VISIBILITY_PUBLIC,
} from '@/pages/home/constant'
import type { SceneGalleryApi } from '@/pages/home/types'

function showSuccess(message: string): void {
  ElMessage({ type: 'success', message, duration: MESSAGE_DISMISS_MS })
}

function showError(message: string): void {
  ElMessage({ type: 'error', message, duration: MESSAGE_DISMISS_MS, showClose: true })
}

/**
 * 场景库钩子：加载「公开的 + 自己的」场景，并把卡片操作翻译成接口调用与路由跳转。
 * 自己的场景进入编辑页，他人公开的场景进入只读查看页。
 */
export function useSceneGallery(): SceneGalleryApi {
  const router = useRouter()
  const authStore = useAuthStore()
  const projectStore = useProjectStore()
  const { confirmDiscardChanges } = useUnsavedChangesConfirm()

  const projects = ref<ProjectSummary[]>([])
  const total = ref(0)
  const page = ref(GALLERY_FIRST_PAGE)
  const pageSize = ref(DEFAULT_PAGE_SIZE)
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const deletingId = ref<string | null>(null)
  const updatingId = ref<string | null>(null)

  const userEmail = computed(() => authStore.user?.email ?? '')

  async function refresh(): Promise<void> {
    isLoading.value = true
    error.value = null
    const offset = (page.value - GALLERY_FIRST_PAGE) * pageSize.value

    try {
      const response = await fetchProjectList({
        limit: pageSize.value,
        offset,
        scope: GALLERY_LIST_SCOPE,
      })
      projects.value = response.items
      total.value = response.total

      // 删除最后一页的最后一项后页码可能越界，自动回退到最后一页。
      if (response.items.length === 0 && response.total > 0 && page.value > GALLERY_FIRST_PAGE) {
        page.value = Math.max(GALLERY_FIRST_PAGE, Math.ceil(response.total / pageSize.value))
        await refresh()
      }
    } catch (refreshError) {
      error.value = describeError(refreshError)
      projects.value = []
      total.value = 0
    } finally {
      isLoading.value = false
    }
  }

  async function changePage(nextPage: number, nextPageSize: number): Promise<void> {
    page.value = Math.max(GALLERY_FIRST_PAGE, nextPage)
    pageSize.value = nextPageSize
    await refresh()
  }

  /** 用户已确认丢弃未保存修改：清空编辑器状态，让编辑页按新路由重新载入。 */
  function discardEditorDraft(): void {
    if (projectStore.isDirty) {
      projectStore.resetScene()
    }
  }

  /** 自己的场景进入编辑器，他人公开的场景进入只读查看页。 */
  async function openScene(project: ProjectSummary): Promise<void> {
    if (!(await confirmDiscardChanges('切换场景'))) {
      return
    }
    discardEditorDraft()
    await router.push(
      project.ownedByMe
        ? { name: ROUTE_NAME_EDITOR, params: { id: project.id } }
        : { name: ROUTE_NAME_VIEWER, params: { id: project.id } },
    )
  }

  /** 新建场景：带上模板进入编辑页，由编辑页按模板初始化草稿。 */
  async function createScene(templateId: ProjectTemplateId): Promise<void> {
    if (!(await confirmDiscardChanges('新建场景'))) {
      return
    }
    discardEditorDraft()
    await router.push({
      name: ROUTE_NAME_EDITOR,
      query: { [EDITOR_TEMPLATE_QUERY_KEY]: templateId },
    })
  }

  async function toggleVisibility(project: ProjectSummary): Promise<void> {
    const nextVisibility = project.visibility === 'public' ? 'private' : 'public'
    updatingId.value = project.id
    try {
      await updateProject(project.id, { visibility: nextVisibility })
      showSuccess(
        nextVisibility === 'public' ? MESSAGE_VISIBILITY_PUBLIC : MESSAGE_VISIBILITY_PRIVATE,
      )
      await refresh()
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
      await refresh()
    } catch (deleteError) {
      showError(describeError(deleteError))
    } finally {
      deletingId.value = null
    }
  }

  async function logout(): Promise<void> {
    await authStore.signOut()
    if (authStore.errorMessage) {
      showError(authStore.errorMessage)
    }
    if (authStore.status === 'anonymous' && router.currentRoute.value.name !== ROUTE_NAME_HOME) {
      await router.replace({ name: ROUTE_NAME_HOME })
    }
  }

  onMounted(() => {
    void refresh()
  })

  return {
    projects,
    total,
    page,
    pageSize,
    isLoading,
    error,
    deletingId,
    updatingId,
    userEmail,
    refresh,
    changePage,
    openScene,
    createScene,
    toggleVisibility,
    removeScene,
    logout,
  }
}
