import { computed, nextTick, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import type { Project, SceneGroup, SceneObject } from '@3d-studio/shared'
import { fetchProject } from '@/api/project-api'
import { describeError } from '@/api/errors'
import { EXPORT_URL_REVOKE_DELAY_MS, EXPORT_SCENE_FILE_NAME, GLB_MIME_TYPE } from '@/constant'
import { ROUTE_NAME_HOME } from '@/router/constant'
import { normalizeSceneGroups } from '@/utils/group'
import { MESSAGE_VIEWER_EXPORT_SUCCESS } from '@/pages/viewer/constant'
import type { SceneViewerApi, SceneViewerOptions, ViewerOutlineRow } from '@/pages/viewer/types'
import type { SceneSelection } from '@/types'

/**
 * 按父子关系把组与对象展开成可顺序渲染的大纲行。
 *
 * 未分组对象排在最后，深度为 0；组内对象紧跟在所属组（含子组）之后。
 * 访问过的组会被跳过，避免历史数据异常时无限递归。
 */
function buildOutlineRows(
  groups: readonly SceneGroup[],
  objects: readonly SceneObject[],
): ViewerOutlineRow[] {
  const rows: ViewerOutlineRow[] = []
  const visitedGroups = new Set<string>()
  const groupIds = new Set(groups.map((group) => group.id))

  const walk = (parentGroupId: string | null, depth: number): void => {
    for (const group of groups) {
      if ((group.parentGroupId ?? null) !== parentGroupId || visitedGroups.has(group.id)) {
        continue
      }
      visitedGroups.add(group.id)
      rows.push({ kind: 'group', id: group.id, name: group.name, depth, visible: group.visible })
      walk(group.id, depth + 1)
      for (const object of objects) {
        if (object.groupId === group.id) {
          rows.push({
            kind: 'object',
            id: object.id,
            name: object.name,
            depth: depth + 1,
            visible: object.visible,
          })
        }
      }
    }
  }
  walk(null, 0)

  for (const object of objects) {
    if (object.groupId !== undefined && groupIds.has(object.groupId)) {
      continue
    }
    rows.push({
      kind: 'object',
      id: object.id,
      name: object.name,
      depth: 0,
      visible: object.visible,
    })
  }

  return rows
}

/**
 * 只读查看页钩子：加载公开场景并维护本地选择集。
 *
 * 查看页不写入 Pinia 的编辑状态（那是编辑器独占的数据源），
 * 因此选择集与场景数据都保存在页面内部，视口只接收 props。
 */
export function useSceneViewer(options: SceneViewerOptions): SceneViewerApi {
  const router = useRouter()
  const project = ref<Project | null>(null)
  const objects = ref<SceneObject[]>([])
  const groups = ref<SceneGroup[]>([])
  const selected = ref<SceneSelection | null>(null)
  const isLoading = ref(false)
  const error = ref<string | null>(null)
  const isExporting = ref(false)

  const outline = computed(() => buildOutlineRows(groups.value, objects.value))
  const selection = computed<SceneSelection | null>(() => selected.value)
  const selectedObject = computed(() => {
    const current = selected.value
    if (current?.kind !== 'object') {
      return null
    }
    return objects.value.find((object) => object.id === current.id) ?? null
  })
  const selectedGroup = computed(() => {
    const current = selected.value
    if (current?.kind !== 'group') {
      return null
    }
    return groups.value.find((group) => group.id === current.id) ?? null
  })

  async function reload(): Promise<void> {
    const id = options.projectId()
    if (!id) {
      error.value = '场景地址不完整'
      return
    }

    isLoading.value = true
    error.value = null
    try {
      const loaded = await fetchProject(id)
      const normalized = normalizeSceneGroups(loaded.objects, loaded.groups)
      project.value = loaded
      objects.value = normalized.objects
      groups.value = normalized.groups
      selected.value = null
      // 视口由 `v-if` 控制，等它渲染完成后再恢复保存的视角。
      await nextTick()
      options.viewportRef.value?.applyCameraState(loaded.camera)
    } catch (loadError) {
      project.value = null
      objects.value = []
      groups.value = []
      error.value = describeError(loadError)
    } finally {
      isLoading.value = false
    }
  }

  function selectRow(row: ViewerOutlineRow): void {
    const current = selected.value
    selected.value =
      current && current.kind === row.kind && current.id === row.id
        ? null
        : { kind: row.kind, id: row.id }
  }

  /** 视口点击只给出 ID，这里按场景数据判断是对象还是组。 */
  function selectById(id: string | null): void {
    if (id === null) {
      selected.value = null
      return
    }
    if (objects.value.some((object) => object.id === id)) {
      selected.value = { kind: 'object', id }
      return
    }
    selected.value = groups.value.some((group) => group.id === id) ? { kind: 'group', id } : null
  }

  function handleAssetError(_id: string, message: string): void {
    ElMessage.error(message)
  }

  async function exportGlb(): Promise<void> {
    if (!project.value) {
      return
    }
    isExporting.value = true
    try {
      const data = await options.viewportRef.value?.exportGlb()
      if (!data) {
        throw new Error('3D 视口尚未就绪')
      }
      const blob = new Blob([data], { type: GLB_MIME_TYPE })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = EXPORT_SCENE_FILE_NAME
      anchor.click()
      window.setTimeout(() => URL.revokeObjectURL(url), EXPORT_URL_REVOKE_DELAY_MS)
      ElMessage.success(MESSAGE_VIEWER_EXPORT_SUCCESS)
    } catch (exportError) {
      ElMessage.error(describeError(exportError))
    } finally {
      isExporting.value = false
    }
  }

  function resetView(): void {
    options.viewportRef.value?.resetView()
  }

  async function backToHome(): Promise<void> {
    await router.push({ name: ROUTE_NAME_HOME })
  }

  onMounted(() => {
    void reload()
  })

  return {
    project,
    objects,
    groups,
    outline,
    selection,
    selectedObject,
    selectedGroup,
    isLoading,
    error,
    isExporting,
    selectRow,
    selectById,
    handleAssetError,
    exportGlb,
    resetView,
    backToHome,
    reload,
  }
}
