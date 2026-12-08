<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Delete } from '@element-plus/icons-vue'
import {
  COORDINATE_ABS_MAX,
  GEOMETRY_PARAMETERS_BY_TYPE,
  PRIMITIVE_LABELS,
  ROTATION_ABS_MAX,
  SCALE_MAX,
  SCALE_MIN,
} from '@3d-studio/shared'
import type { GeometryParameterKey, SceneObject, Vec3 } from '@3d-studio/shared'
import Vector3Field from './Vector3Field.vue'
import {
  COLOR_PRESET,
  EMPTY_SELECTION_HINT,
  ROTATION_INPUT_STEP,
  TRANSFORM_INPUT_STEP,
} from '@/constant'
import type { AxisKey, TransformGroup } from '@/types'

const props = defineProps<{
  object: SceneObject | null
}>()

const emit = defineEmits<{
  rename: [id: string, name: string]
  transform: [id: string, group: TransformGroup, axis: AxisKey, value: number]
  color: [id: string, color: string]
  'geometry-parameter': [id: string, key: GeometryParameterKey, value: number]
  visible: [id: string, visible: boolean]
  remove: [id: string]
}>()

const AXES: readonly AxisKey[] = ['x', 'y', 'z']

const nameDraft = ref('')
const geometryParameters = computed(() =>
  props.object && props.object.type !== 'importedMesh'
    ? GEOMETRY_PARAMETERS_BY_TYPE[props.object.type]
    : [],
)

watch(
  () => props.object?.name ?? '',
  (name) => {
    nameDraft.value = name
  },
  { immediate: true },
)

function commitName(): void {
  const target = props.object
  if (!target) {
    return
  }
  if (nameDraft.value.trim() === '') {
    nameDraft.value = target.name
    return
  }
  emit('rename', target.id, nameDraft.value)
}

function handleColorChange(value: string | null): void {
  if (!props.object) {
    return
  }
  emit('color', props.object.id, value ?? props.object.color)
}

function getGeometryValue(key: GeometryParameterKey, defaultValue: number): number {
  return props.object?.geometry?.[key] ?? defaultValue
}

function handleGeometryChange(key: GeometryParameterKey, value: number | undefined): void {
  if (!props.object || typeof value !== 'number' || !Number.isFinite(value)) {
    return
  }
  emit('geometry-parameter', props.object.id, key, value)
}

function handleVisibleChange(value: string | number | boolean): void {
  if (!props.object) {
    return
  }
  emit('visible', props.object.id, Boolean(value))
}

function handleVectorUpdate(group: TransformGroup, next: Vec3): void {
  const target = props.object
  if (!target) {
    return
  }
  const current = target.transform[group]
  for (const axis of AXES) {
    if (next[axis] !== current[axis]) {
      emit('transform', target.id, group, axis, next[axis])
    }
  }
}

function handleRemove(): void {
  if (props.object) {
    emit('remove', props.object.id)
  }
}
</script>

<template>
  <section class="panel" aria-label="属性面板">
    <header class="panel__header">
      <div class="panel__heading">
        <h2 class="panel__title">属性检查器</h2>
        <p class="panel__subtitle">
          {{ object ? object.name : '选择对象以编辑' }}
        </p>
      </div>
      <el-tag v-if="object" size="small" effect="plain" round>
        {{ object.type === 'importedMesh' ? '导入模型' : PRIMITIVE_LABELS[object.type] }}
      </el-tag>
    </header>

    <el-scrollbar class="panel__body">
      <div v-if="object" class="properties">
        <el-form label-position="top" size="small" @submit.prevent>
          <el-form-item label="名称">
            <el-input
              v-model="nameDraft"
              maxlength="60"
              placeholder="对象名称"
              @change="commitName"
              @blur="commitName"
            />
          </el-form-item>

          <el-form-item v-if="object.type !== 'importedMesh'" label="颜色">
            <el-color-picker
              :model-value="object.color"
              :predefine="COLOR_PRESET"
              size="small"
              @change="handleColorChange"
            />
          </el-form-item>

          <el-form-item label="可见">
            <el-switch
              :model-value="object.visible"
              size="small"
              aria-label="对象是否可见"
              @change="handleVisibleChange"
            />
          </el-form-item>

          <el-form-item label="几何参数" class="properties__geometry-heading" />
          <el-form-item
            v-for="parameter in geometryParameters"
            :key="parameter.key"
            :label="parameter.label"
          >
            <el-input-number
              :model-value="getGeometryValue(parameter.key, parameter.defaultValue)"
              :min="parameter.min"
              :max="parameter.max"
              :step="parameter.step"
              :precision="parameter.precision"
              size="small"
              controls-position="right"
              @update:model-value="
                (value: number | undefined) => handleGeometryChange(parameter.key, value)
              "
            />
          </el-form-item>
        </el-form>

        <div class="properties__divider" role="separator">变换</div>

        <Vector3Field
          label="位置"
          :model-value="object.transform.position"
          :step="TRANSFORM_INPUT_STEP"
          :min="-COORDINATE_ABS_MAX"
          :max="COORDINATE_ABS_MAX"
          @update:model-value="(next) => handleVectorUpdate('position', next)"
        />
        <Vector3Field
          label="旋转（度）"
          :model-value="object.transform.rotation"
          :step="ROTATION_INPUT_STEP"
          :min="-ROTATION_ABS_MAX"
          :max="ROTATION_ABS_MAX"
          @update:model-value="(next) => handleVectorUpdate('rotation', next)"
        />
        <Vector3Field
          label="缩放"
          :model-value="object.transform.scale"
          :step="TRANSFORM_INPUT_STEP"
          :min="SCALE_MIN"
          :max="SCALE_MAX"
          @update:model-value="(next) => handleVectorUpdate('scale', next)"
        />

        <el-button
          class="properties__delete"
          type="danger"
          plain
          size="small"
          :icon="Delete"
          @click="handleRemove"
        >
          删除该对象
        </el-button>
      </div>

      <el-empty v-else :description="EMPTY_SELECTION_HINT" :image-size="72" />
    </el-scrollbar>
  </section>
</template>

<style scoped>
.panel {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
  background: var(--app-surface);
  border: 1px solid var(--app-border);
  border-radius: 14px;
  box-shadow: var(--app-panel-shadow);
  overflow: hidden;
}

.panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 13px 15px;
  border-bottom: 1px solid var(--app-border);
}

.panel__heading {
  display: grid;
  min-width: 0;
  gap: 2px;
}

.panel__title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--app-text-primary);
}

.panel__subtitle {
  overflow: hidden;
  color: var(--app-text-secondary);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.panel__body {
  flex: 1 1 auto;
  min-height: 0;
  padding: 14px;
}

.properties {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.properties__divider {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--app-text-secondary);
}

.properties__divider::after {
  content: '';
  flex: 1 1 auto;
  height: 1px;
  background: var(--app-border);
}

.properties__delete {
  margin-top: 4px;
  align-self: flex-start;
}

:deep(.el-form-item) {
  margin-bottom: 10px;
}

:deep(.el-form-item__label) {
  padding-bottom: 4px;
  font-size: 13px;
  color: var(--app-text-secondary);
}

:deep(.properties__geometry-heading) {
  margin: 4px 0 0;
}

:deep(.properties__geometry-heading .el-form-item__label) {
  font-weight: 600;
  color: var(--app-text-primary);
}
</style>
