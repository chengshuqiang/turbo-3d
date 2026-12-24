import { nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { PROJECT_TEMPLATES, createProjectTemplateScene } from '@3d-studio/shared'
import type { CameraState, ProjectTemplateId } from '@3d-studio/shared'
import { fetchProject } from '@/api/project-api'
import { describeError } from '@/api/errors'
import { useProjectStore } from '@/stores/use-project-store'
import { createSceneObjectId } from '@/utils/id'
import {
  EDITOR_TEMPLATE_QUERY_KEY,
  ROUTE_NAME_EDITOR,
  ROUTE_NAME_HOME,
  ROUTE_NAME_VIEWER,
} from '@/router/constant'
import { MESSAGE_FOREIGN_SCENE } from '@/pages/workspace/constant'
import type { WorkspaceRouteApi, WorkspaceRouteOptions } from '@/pages/workspace/types'

/** 模板参数来自 URL，必须先确认是已登记的模板 ID。 */
function parseTemplateId(value: unknown): ProjectTemplateId | null {
  if (typeof value !== 'string') {
    return null
  }
  const template = PROJECT_TEMPLATES.find((item) => item.id === value)
  return template ? template.id : null
}

/**
 * 工作区路由钩子：把 `/editor/:id?` 映射成编辑器状态。
 *
 * - 有 `id` 时拉取项目：自己的项目进入编辑，他人公开项目自动跳转只读查看页；
 * - 无 `id` 时按 `?template=` 初始化草稿（新建项目也走这条路径）；
 * - 刷新页面或直接粘贴链接同样能恢复到正确场景。
 */
export function useWorkspaceRoute(options: WorkspaceRouteOptions): WorkspaceRouteApi {
  const store = useProjectStore()
  const route = useRoute()
  const router = useRouter()
  const isRouteLoading = ref(false)
  /** 连续切换项目时只让最后一次请求生效，避免旧响应覆盖新场景。 */
  let loadSequence = 0

  function applyCamera(camera: CameraState | null): void {
    // 模板初始化可能发生在首屏 setup 阶段，此时视口尚未挂载；等一次渲染后再恢复视角。
    void nextTick(() => options.viewportRef.value?.applyCameraState(camera))
  }

  function applyTemplate(templateId: ProjectTemplateId): void {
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
    applyCamera(scene.camera)
  }

  function resetDraft(): void {
    store.resetScene()
    applyCamera(null)
  }

  async function openOwnedProject(projectId: string): Promise<void> {
    if (store.projectId === projectId) {
      return
    }
    const sequence = ++loadSequence
    isRouteLoading.value = true
    try {
      const project = await fetchProject(projectId)
      if (sequence !== loadSequence) {
        return
      }
      if (!project.ownedByMe) {
        ElMessage.info(MESSAGE_FOREIGN_SCENE)
        await router.replace({ name: ROUTE_NAME_VIEWER, params: { id: projectId } })
        return
      }
      store.loadProject(project)
      applyCamera(project.camera)
    } catch (error) {
      if (sequence !== loadSequence) {
        return
      }
      ElMessage.error(describeError(error))
      resetDraft()
      await router.replace({ name: ROUTE_NAME_HOME })
    } finally {
      if (sequence === loadSequence) {
        isRouteLoading.value = false
      }
    }
  }

  watch(
    [() => route.name, () => route.params.id, () => route.query[EDITOR_TEMPLATE_QUERY_KEY]],
    () => {
      if (route.name !== ROUTE_NAME_EDITOR) {
        return
      }

      const projectId = typeof route.params.id === 'string' ? route.params.id : null
      if (projectId) {
        void openOwnedProject(projectId)
        return
      }

      const templateId = parseTemplateId(route.query[EDITOR_TEMPLATE_QUERY_KEY])
      if (templateId) {
        applyTemplate(templateId)
        return
      }
      // 从已保存项目切回“新场景”地址时清空旧内容；已是空白草稿则保持不动。
      if (store.projectId !== null) {
        resetDraft()
      }
    },
    { immediate: true },
  )

  return { isRouteLoading, applyTemplate }
}
