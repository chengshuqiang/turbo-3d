import { computed, ref, watch } from 'vue'
import { GEOMETRY_PARAMETERS_BY_TYPE, isPrimitiveType } from '@3d-studio/shared'
import type { GeometryParameterKey, Vec3 } from '@3d-studio/shared'
import type { TransformGroup } from '@/types'
import { AXIS_KEYS } from '@/pages/workspace/constant'
import type { PropertyEditorApi, PropertyEditorOptions } from '@/pages/workspace/types'

/**
 * 属性面板钩子：名称草稿、几何参数派生与三个变换分组的逐轴提交。
 * 组件只负责模板绑定，任何写操作都通过 `options` 回调交给页面。
 */
export function usePropertyEditor(options: PropertyEditorOptions): PropertyEditorApi {
  const nameDraft = ref('')

  const geometryParameters = computed(() => {
    const object = options.object()
    return object && isPrimitiveType(object.type) ? GEOMETRY_PARAMETERS_BY_TYPE[object.type] : []
  })

  watch(
    () => options.object()?.name ?? '',
    (name) => {
      nameDraft.value = name
    },
    { immediate: true },
  )

  function commitName(): void {
    const target = options.object()
    if (!target) {
      return
    }
    if (nameDraft.value.trim() === '') {
      nameDraft.value = target.name
      return
    }
    options.onRename(target.id, nameDraft.value)
  }

  function handleColorChange(value: string | null): void {
    const target = options.object()
    if (!target) {
      return
    }
    options.onColor(target.id, value ?? target.color)
  }

  function getGeometryValue(key: GeometryParameterKey, defaultValue: number): number {
    return options.object()?.geometry?.[key] ?? defaultValue
  }

  function handleGeometryChange(key: GeometryParameterKey, value: number | undefined): void {
    const target = options.object()
    if (!target || typeof value !== 'number' || !Number.isFinite(value)) {
      return
    }
    options.onGeometryParameter(target.id, key, value)
  }

  function handleVisibleChange(value: string | number | boolean): void {
    const target = options.object()
    if (!target) {
      return
    }
    options.onVisible(target.id, Boolean(value))
  }

  function handleVectorUpdate(group: TransformGroup, next: Vec3): void {
    const target = options.object()
    if (!target) {
      return
    }
    const current = target.transform[group]
    for (const axis of AXIS_KEYS) {
      if (next[axis] !== current[axis]) {
        options.onTransform(target.id, group, axis, next[axis])
      }
    }
  }

  function handleRemove(): void {
    const target = options.object()
    if (target) {
      options.onRemove(target.id)
    }
  }

  return {
    nameDraft,
    geometryParameters,
    commitName,
    handleColorChange,
    getGeometryValue,
    handleGeometryChange,
    handleVisibleChange,
    handleVectorUpdate,
    handleRemove,
  }
}
