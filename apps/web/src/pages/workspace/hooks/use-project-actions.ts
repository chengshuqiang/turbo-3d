import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { PROJECT_TEMPLATES, createProjectTemplateScene } from '@3d-studio/shared'
import type { ProjectSummary, ProjectTemplateId } from '@3d-studio/shared'
import { useProjectStore } from '@/stores/use-project-store'
import { useAuthStore } from '@/stores/use-auth-store'
import { createSceneObjectId } from '@/utils/id'
import type { ProjectActionsApi, ProjectActionsOptions } from '@/pages/workspace/types'

/**
 * 项目动作钩子：保存、新建、打开、删除、登出与“未保存修改”确认。
 * 组件只消费返回的动作，不再直接调用 API 或弹确认框。
 */
export function useProjectActions(options: ProjectActionsOptions): ProjectActionsApi {
  const store = useProjectStore()
  const authStore = useAuthStore()
  const isLibraryOpen = ref(false)
  const isGenerationDialogOpen = ref(false)
  const { library, viewportRef } = options

  onMounted(() => {
    // 进入工作区即请求一次项目列表：服务端会在用户没有任何项目时创建默认汽车项目。
    void library.refresh()
  })

  /** 有未保存修改时先确认，避免新建/载入导致数据丢失。 */
  async function confirmDiscardChanges(actionLabel: string): Promise<boolean> {
    if (!store.isDirty) {
      return true
    }
    try {
      await ElMessageBox.confirm(
        `当前场景有未保存的修改，${actionLabel}会丢失这些修改。是否继续？`,
        '未保存的修改',
        { type: 'warning', confirmButtonText: '继续', cancelButtonText: '取消' },
      )
      return true
    } catch {
      return false
    }
  }

  async function saveProject(): Promise<void> {
    await library.save()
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
    if (loaded) {
      isLibraryOpen.value = false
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
    await library.remove(project.id)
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
    const scene = createProjectTemplateScene(template.id, createSceneObjectId)
    store.startDraftScene({
      name: template.projectName,
      description: template.projectDescription,
      objects: scene.objects,
      groups: scene.groups,
      camera: scene.camera,
    })
    viewportRef.value?.applyCameraState(scene.camera)
    isLibraryOpen.value = false
    ElMessage.success(`已新建「${template.label}」场景，保存后加入项目库`)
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
    logout,
  }
}
