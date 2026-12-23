import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { PROJECT_TEMPLATES } from '@3d-studio/shared'
import type { ProjectSummary, ProjectTemplateId } from '@3d-studio/shared'
import { useProjectStore } from '@/stores/use-project-store'
import { useAuthStore } from '@/stores/use-auth-store'
import { useUnsavedChangesConfirm } from '@/composables/use-unsaved-changes-confirm'
import { EDITOR_TEMPLATE_QUERY_KEY, ROUTE_NAME_EDITOR, ROUTE_NAME_HOME } from '@/router/constant'
import type { ProjectActionsApi, ProjectActionsOptions } from '@/pages/workspace/types'

/**
 * 项目动作钩子：保存、新建、打开、删除、返回场景库与登出。
 * 组件只消费返回的动作，不再直接调用 API、弹确认框或拼路由。
 */
export function useProjectActions(options: ProjectActionsOptions): ProjectActionsApi {
  const store = useProjectStore()
  const authStore = useAuthStore()
  const route = useRoute()
  const router = useRouter()
  const { confirmDiscardChanges } = useUnsavedChangesConfirm()
  const isLibraryOpen = ref(false)
  const isGenerationDialogOpen = ref(false)
  const { library, viewportRef, applyTemplate } = options

  /** 当前 URL 中的项目 ID，用于判断保存/打开后是否需要同步地址栏。 */
  function currentRouteId(): string | null {
    return typeof route.params.id === 'string' ? route.params.id : null
  }

  onMounted(() => {
    // 进入工作区即请求一次项目列表：服务端会在用户没有任何项目时创建默认汽车项目。
    void library.refresh()
  })

  async function saveProject(): Promise<void> {
    if (!(await library.save())) {
      return
    }
    const projectId = store.projectId
    if (projectId && currentRouteId() !== projectId) {
      // 首次保存后把草稿地址换成 `/editor/:id`，同时清掉 `?template=`，刷新后仍载入该场景。
      await router.replace({ name: ROUTE_NAME_EDITOR, params: { id: projectId } })
    }
  }

  async function openLibrary(): Promise<void> {
    isLibraryOpen.value = true
    await library.refresh()
  }

  async function openProject(projectId: string): Promise<void> {
    if (!(await confirmDiscardChanges('载入其他项目'))) {
      return
    }
    const loaded = await library.open(projectId)
    if (!loaded) {
      return
    }
    isLibraryOpen.value = false
    if (currentRouteId() !== projectId) {
      await router.replace({ name: ROUTE_NAME_EDITOR, params: { id: projectId } })
    }
  }

  async function removeProject(project: ProjectSummary): Promise<void> {
    try {
      await ElMessageBox.confirm(
        `确定删除场景「${project.name}」吗？该操作不可撤销。`,
        '删除项目',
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
    const wasCurrent = store.projectId === project.id
    await library.remove(project.id)
    if (wasCurrent) {
      // 项目已删除但场景内容保留为未保存草稿，地址回到“新场景”。
      await router.replace({ name: ROUTE_NAME_EDITOR })
    }
  }

  /** 三视图生成必须绑定已保存的项目，未保存时引导用户先打开或新建项目。 */
  async function requestGeneration(): Promise<void> {
    if (!store.projectId) {
      ElMessage.info('请先从项目库打开现有项目，或新建并保存项目，再上传三视图生成模型')
      await openLibrary()
      return
    }
    isGenerationDialogOpen.value = true
  }

  async function newProject(templateId: ProjectTemplateId = 'blank'): Promise<void> {
    if (!(await confirmDiscardChanges('新建场景'))) {
      return
    }
    const template = PROJECT_TEMPLATES.find((item) => item.id === templateId)
    if (!template) {
      return
    }
    isLibraryOpen.value = false
    applyTemplate(template.id)
    // 地址同步成带模板参数的草稿地址；刷新后仍能恢复到同一模板。
    await router.replace({
      name: ROUTE_NAME_EDITOR,
      query: { [EDITOR_TEMPLATE_QUERY_KEY]: template.id },
    })
    ElMessage.success(`已新建「${template.label}」场景，保存后加入项目库`)
  }

  async function openHome(): Promise<void> {
    if (!(await confirmDiscardChanges('返回场景库'))) {
      return
    }
    if (store.isDirty) {
      // 用户已确认丢弃，清空草稿避免回到首页后重复提示。
      store.resetScene()
      viewportRef.value?.applyCameraState(null)
    }
    await router.push({ name: ROUTE_NAME_HOME })
  }

  async function logout(): Promise<void> {
    if (!(await confirmDiscardChanges('退出登录'))) {
      return
    }
    await authStore.signOut()
    if (authStore.errorMessage) {
      ElMessage.error(authStore.errorMessage)
    }
  }

  return {
    isLibraryOpen,
    isGenerationDialogOpen,
    saveProject,
    openLibrary,
    openProject,
    removeProject,
    requestGeneration,
    newProject,
    openHome,
    logout,
  }
}
