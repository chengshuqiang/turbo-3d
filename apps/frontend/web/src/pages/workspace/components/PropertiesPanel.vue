<script setup lang="ts">
import { Delete } from '@element-plus/icons-vue'
import {
  COORDINATE_ABS_MAX,
  GROUP_NAME_MAX_LENGTH,
  OBJECT_NAME_MAX_LENGTH,
  ROTATION_ABS_MAX,
  SCALE_MAX,
  SCALE_MIN,
  isPrimitiveType,
} from '@3d-studio/shared'
import type { GeometryParameterKey, SceneGroup, SceneObject } from '@3d-studio/shared'
import Vector3Field from '@/pages/workspace/components/Vector3Field.vue'
import {
  COLOR_PRESET,
  EMPTY_SELECTION_HINT,
  ROTATION_INPUT_STEP,
  TRANSFORM_INPUT_STEP,
} from '@/constant'
import type { AxisKey, TransformGroup } from '@/types'
import { EMPTY_STATE_IMAGE_SIZE } from '@/pages/workspace/constant'
import { usePropertyEditor } from '@/pages/workspace/hooks/use-property-editor'
import { useGroupEditor } from '@/pages/workspace/hooks/use-group-editor'
import { getObjectTypeLabel } from '@/utils/object-label'

const props = defineProps<{
  object: SceneObject | null
  group: SceneGroup | null
}>()

const emit = defineEmits<{
  rename: [id: string, name: string]
  transform: [id: string, group: TransformGroup, axis: AxisKey, value: number]
  color: [id: string, color: string]
  'geometry-parameter': [id: string, key: GeometryParameterKey, value: number]
  visible: [id: string, visible: boolean]
  remove: [id: string]
  'rename-group': [id: string, name: string]
  'group-transform': [id: string, group: TransformGroup, axis: AxisKey, value: number]
  'group-visible': [id: string, visible: boolean]
  ungroup: [id: string]
  'delete-group': [id: string]
}>()

const objectEditor = usePropertyEditor({
  object: () => props.object,
  onRename: (id, name) => emit('rename', id, name),
  onTransform: (id, group, axis, value) => emit('transform', id, group, axis, value),
  onColor: (id, color) => emit('color', id, color),
  onGeometryParameter: (id, key, value) => emit('geometry-parameter', id, key, value),
  onVisible: (id, visible) => emit('visible', id, visible),
  onRemove: (id) => emit('remove', id),
})

const groupEditor = useGroupEditor({
  group: () => props.group,
  onRename: (id, name) => emit('rename-group', id, name),
  onTransform: (id, group, axis, value) => emit('group-transform', id, group, axis, value),
  onVisible: (id, visible) => emit('group-visible', id, visible),
  onUngroup: (id) => emit('ungroup', id),
  onDelete: (id) => emit('delete-group', id),
})

const {
  nameDraft,
  geometryParameters,
  commitName,
  handleColorChange,
  getGeometryValue,
  handleGeometryChange,
  handleVisibleChange,
  handleVectorUpdate,
  handleRemove,
} = objectEditor

const {
  nameDraft: groupNameDraft,
  commitName: commitGroupName,
  handleVisibleChange: handleGroupVisibleChange,
  handleVectorUpdate: handleGroupVectorUpdate,
  handleUngroup,
  handleDeleteGroup,
} = groupEditor
</script>

<template>
  <section class="panel" aria-label="属性面板">
    <header class="panel__header">
      <div class="panel__heading">
        <h2 class="panel__title">属性检查器</h2>
        <p class="panel__subtitle">
          {{ object ? object.name : group ? group.name : '选择对象或组以编辑' }}
        </p>
      </div>
      <el-tag v-if="object" size="small" effect="plain" round>
        {{ getObjectTypeLabel(object) }}
      </el-tag>
      <el-tag v-else-if="group" size="small" effect="plain" round>组</el-tag>
    </header>

    <el-scrollbar class="panel__body">
      <div v-if="object" class="properties">
        <el-form label-position="top" size="small" @submit.prevent>
          <el-form-item label="名称" class="properties__item">
            <el-input
              v-model="nameDraft"
              :maxlength="OBJECT_NAME_MAX_LENGTH"
              placeholder="对象名称"
              @change="commitName"
              @blur="commitName"
            />
          </el-form-item>

          <el-form-item v-if="isPrimitiveType(object.type)" label="颜色" class="properties__item">
            <el-color-picker
              :model-value="object.color"
              :predefine="COLOR_PRESET"
              size="small"
              @change="handleColorChange"
            />
          </el-form-item>

          <el-form-item label="可见" class="properties__item">
            <el-switch
              :model-value="object.visible"
              size="small"
              aria-label="对象是否可见"
              @change="handleVisibleChange"
            />
          </el-form-item>

          <h3 class="properties__section-title">几何参数</h3>
          <el-form-item
            v-for="parameter in geometryParameters"
            :key="parameter.key"
            :label="parameter.label"
            class="properties__item"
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

      <div v-else-if="group" class="properties">
        <el-form label-position="top" size="small" @submit.prevent>
          <el-form-item label="组名称" class="properties__item">
            <el-input
              v-model="groupNameDraft"
              :maxlength="GROUP_NAME_MAX_LENGTH"
              placeholder="组名称"
              @change="commitGroupName"
              @blur="commitGroupName"
            />
          </el-form-item>

          <el-form-item label="可见" class="properties__item">
            <el-switch
              :model-value="group.visible"
              size="small"
              aria-label="组及其成员是否可见"
              @change="handleGroupVisibleChange"
            />
          </el-form-item>
        </el-form>

        <div class="properties__divider" role="separator">组变换</div>

        <Vector3Field
          label="位置"
          :model-value="group.transform.position"
          :step="TRANSFORM_INPUT_STEP"
          :min="-COORDINATE_ABS_MAX"
          :max="COORDINATE_ABS_MAX"
          @update:model-value="(next) => handleGroupVectorUpdate('position', next)"
        />
        <Vector3Field
          label="旋转（度）"
          :model-value="group.transform.rotation"
          :step="ROTATION_INPUT_STEP"
          :min="-ROTATION_ABS_MAX"
          :max="ROTATION_ABS_MAX"
          @update:model-value="(next) => handleGroupVectorUpdate('rotation', next)"
        />
        <Vector3Field
          label="缩放"
          :model-value="group.transform.scale"
          :step="TRANSFORM_INPUT_STEP"
          :min="SCALE_MIN"
          :max="SCALE_MAX"
          @update:model-value="(next) => handleGroupVectorUpdate('scale', next)"
        />

        <p class="properties__hint">组变换会作用于全部成员对象。</p>

        <el-button
          class="properties__delete"
          type="danger"
          plain
          size="small"
          :icon="Delete"
          @click="handleUngroup"
        >
          解散该组
        </el-button>
        <el-button
          class="properties__delete"
          type="danger"
          size="small"
          :icon="Delete"
          title="删除组及组内模型与子组，操作前会二次确认"
          @click="handleDeleteGroup"
        >
          删除该组（含内容）
        </el-button>
      </div>

      <el-empty v-else :description="EMPTY_SELECTION_HINT" :image-size="EMPTY_STATE_IMAGE_SIZE" />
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
  border: var(--app-hairline) solid var(--app-border);
  border-radius: var(--app-panel-radius);
  box-shadow: var(--app-panel-shadow);
  overflow: hidden;
}

.panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--app-panel-header-padding);
  border-bottom: var(--app-hairline) solid var(--app-border);
}

.panel__heading {
  display: grid;
  min-width: 0;
  gap: var(--app-space-2);
}

.panel__title {
  margin: 0;
  font-size: var(--app-font-md);
  font-weight: 600;
  color: var(--app-text-primary);
}

.panel__subtitle {
  overflow: hidden;
  color: var(--app-text-secondary);
  font-size: var(--app-font-xs);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.panel__body {
  flex: 1 1 auto;
  min-height: 0;
  padding: var(--app-panel-padding);
}

.properties {
  display: flex;
  flex-direction: column;
  gap: var(--app-space-md);
}

.properties__divider {
  display: flex;
  align-items: center;
  gap: var(--app-space-xs);
  font-size: var(--app-font-xs);
  color: var(--app-text-secondary);
}

.properties__divider::after {
  content: '';
  flex: 1 1 auto;
  height: var(--app-hairline);
  background: var(--app-border);
}

.properties__delete {
  margin-top: var(--app-space-2xs);
  align-self: flex-start;
}

.properties__hint {
  margin: 0;
  font-size: var(--app-font-xs);
  color: var(--app-text-secondary);
}

.properties__section-title {
  margin: var(--app-space-2xs) 0 0;
  font-size: var(--app-font-sm);
  font-weight: 600;
  color: var(--app-text-primary);
}

/* 表单项间距与标签字号使用 Element Plus 官方 CSS 变量，不覆盖组件库内部类名。 */
.properties :deep(.properties__item) {
  --el-form-item-margin-bottom: var(--app-space-sm);
  --el-form-label-font-size: var(--app-font-sm);
}
</style>
