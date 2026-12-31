<script setup lang="ts">
import type { Vec3 } from '@3d-studio/shared'
import type { AxisKey } from '@/types'
import { AXIS_KEYS } from '@/pages/workspace/constant'

const props = withDefaults(
  defineProps<{
    label: string
    modelValue: Vec3
    step: number
    min: number
    max: number
    precision?: number
    disabled?: boolean
  }>(),
  { precision: 2, disabled: false },
)

const emit = defineEmits<{ 'update:modelValue': [value: Vec3] }>()

function handleChange(axis: AxisKey, value: number | null | undefined): void {
  const next = typeof value === 'number' && Number.isFinite(value) ? value : props.modelValue[axis]
  if (next === props.modelValue[axis]) {
    return
  }
  emit('update:modelValue', { ...props.modelValue, [axis]: next })
}
</script>

<template>
  <div class="vector-field">
    <span class="vector-field__label">{{ label }}</span>
    <div class="vector-field__inputs">
      <div v-for="axis in AXIS_KEYS" :key="axis" class="vector-field__item">
        <span class="vector-field__axis" :class="`vector-field__axis--${axis}`">
          {{ axis.toUpperCase() }}
        </span>
        <el-input-number
          :model-value="modelValue[axis]"
          :step="step"
          :min="min"
          :max="max"
          :precision="precision"
          :controls="false"
          :disabled="disabled"
          size="small"
          class="vector-field__number"
          @update:model-value="(value: number | undefined) => handleChange(axis, value)"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.vector-field {
  display: flex;
  flex-direction: column;
  gap: var(--app-space-6);
}

.vector-field__label {
  font-size: var(--app-font-xs);
  color: var(--app-text-secondary);
}

.vector-field__inputs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--app-space-6);
}

.vector-field__item {
  display: flex;
  align-items: center;
  gap: var(--app-space-2xs);
}

.vector-field__axis {
  flex: 0 0 auto;
  width: 14px;
  font-size: var(--app-font-xs);
  font-weight: 600;
  text-align: center;
  color: var(--app-text-secondary);
}

.vector-field__axis--x {
  color: var(--app-axis-x);
}

.vector-field__axis--y {
  color: var(--app-axis-y);
}

.vector-field__axis--z {
  color: var(--app-axis-z);
}

.vector-field__number {
  width: 100%;
}
</style>
