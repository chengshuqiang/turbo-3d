import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { DEFAULT_PAGE_SIZE } from '@3d-studio/shared'
import type { ProjectListScope, ProjectSummary, ProjectTemplateId } from '@3d-studio/shared'
import { fetchProjectList } from '@/api/project-api'
import { describeError } from '@/api/errors'
import { useAuthStore } from '@/stores/use-auth-store'
import { useProjectStore } from '@/stores/use-project-store'
import { useUnsavedChangesConfirm } from '@/composables/use-unsaved-changes-confirm'
import { GALLERY_FIRST_PAGE } from '@/constant'
import {
  EDITOR_TEMPLATE_QUERY_KEY,
  ROUTE_NAME_EDITOR,
  ROUTE_NAME_HOME,
  ROUTE_NAME_VIEWER,
} from '@/router/constant'
import { showError } from '@/utils/notice'
import type { SceneGalleryApi } from '@/types'

/**
 * 场景列表钩子：按 `scope` 拉取分页数据，并把卡片点击翻译成路由跳转。
 * 自己的场景进入编辑页，他人公开的场景进入只读查看页。
 */
export function useSceneGallery(scope: ProjectListScope): SceneGalleryApi {
  const router = useRouter()
  const authStore = useAuthStore()
  const projectStore = useProjectStore()
  const { confirmDiscardChanges } = useUnsavedChangesConfirm()

  const projects = ref<ProjectSummary[]>([])
  const totalPage = ref(0)
  const page = ref(GALLERY_FIRST_PAGE)
  const pageSize = ref(DEFAULT_PAGE_SIZE)
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  const userEmail = computed(() => authStore.user?.email ?? '')

  async function refresh(): Promise<void> {
    isLoading.value = true
    error.value = null
    const offset = (page.value - GALLERY_FIRST_PAGE) * pageSize.value

    try {
      const response = await fetchProjectList({
        limit: pageSize.value,
        offset,
        scope,
      })
      projects.value = response.list
      totalPage.value = response.page.totalPage

      // 删除最后一页的最后一项后页码可能越界，自动回退到最后一页。
      if (
        response.list.length === 0 &&
        response.page.totalPage > 0 &&
        page.value > GALLERY_FIRST_PAGE
      ) {
        page.value = Math.max(GALLERY_FIRST_PAGE, response.page.totalPage)
        await refresh()
      }
    } catch (refreshError) {
      error.value = describeError(refreshError)
      projects.value = []
      totalPage.value = 0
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
    totalPage,
    page,
    pageSize,
    isLoading,
    error,
    userEmail,
    refresh,
    changePage,
    openScene,
    createScene,
    logout,
  }
}
