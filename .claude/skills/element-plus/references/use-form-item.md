---
skill: element-plus
title: useFormItem
category: 组合式工具（内部导出，谨慎使用）
names: [useFormItem]
summary: 内部组合式函数，在自研表单控件里读取所在 FormItem 的尺寸与校验状态
---

# `useFormItem`

> Element Plus（element-plus）· 分类：组合式工具（内部导出，谨慎使用） · [返回目录](../index.md)

## 用途

让自研的输入类组件「感知自己处在哪个 `FormItem` 里」，从而继承该表单项的尺寸、校验状态（成功 / 失败边框）、禁用与只读语义。这样自研控件放进 `Form` 后，视觉与内置控件保持一致，不需要业务逐个传 `size`。

## 何时使用 / 何时不用

- 用：团队内部封装的表单控件（富文本、自定义选择器）需要跟随 `FormItem` 的 `size`。
- 用：需要根据校验状态给自研控件加红 / 绿边框。
- 用：需要读取表单项的禁用状态，统一禁用内部所有可交互元素。
- 不用：普通业务页面里直接调用，它属于内部实现细节，随时可能调整。
- 不用：只想拿全局尺寸，用 `useSize` 或 `ConfigProvider` 的 `size`。

## 关键 API

| 属性 / 事件 / 插槽       | 说明与取值                       | 默认值或注意事项                               |
| ------------------------ | -------------------------------- | ---------------------------------------------- |
| `useFormItem()`          | 返回 `{ form, formItem }` 上下文 | 两者都可能是 `undefined`，必须判空             |
| `formItem.size`          | 表单项尺寸                       | 未设置时为 `undefined`，需回落到全局尺寸       |
| `formItem.validateState` | 校验状态字符串                   | 常见取值如 `success` / `error`，以安装版本为准 |
| `formItem.disabled`      | 是否禁用                         | 与 `Form` 的 `disabled` 联动                   |
| `form.disabled`          | 表单级禁用                       | 优先级需与 `formItem` 组合判断                 |
| 内部导出路径             | 从 `element-plus` 内部模块导入   | 路径与签名不保证向后兼容                       |

## 使用规范

1. 只在自研表单控件内部使用，业务页面直接调用会把实现细节泄漏到业务代码，升级时难以维护。
2. `form` 与 `formItem` 都可能为 `undefined`（控件不在 `FormItem` 内），必须判空后再读取。
3. 尺寸优先级固定：组件自身 `props.size` → `formItem.size` → 全局 `size`，不要打乱顺序。
4. 禁用判断要合并 `form.disabled` 与 `formItem.disabled`，只读其一会出现「表单整体禁用但控件仍可点」。
5. 该类内部导出没有稳定的语义化版本保证，升级 `element-plus` 前要回归自研控件。
6. 不要用它去实现业务规则（如「某字段必填」），业务规则仍在 `rules` 中声明。

## 反例

```vue
<!-- 错误：不判空直接解构，控件脱离 FormItem 使用时运行时报错 -->
<script setup lang="ts">
const { formItem } = useFormItem()
const size = formItem.size // formItem 可能为 undefined
</script>
```

## 示例

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { useFormItem, useSize } from 'element-plus'

const props = defineProps<{ modelValue: string; size?: 'large' | 'default' | 'small' }>()
const { form, formItem } = useFormItem()

// 尺寸优先级：自身 props → FormItem → 全局
const globalSize = useSize(props)
const size = computed(() => props.size ?? formItem?.size ?? globalSize.value)
// 禁用需同时考虑表单与表单项
const disabled = computed(() => Boolean(form?.disabled || formItem?.disabled))
// 校验状态用于边框配色
const status = computed(() => formItem?.validateState)
</script>

<template>
  <div
    class="my-field"
    :class="[`is-${size}`, status ? `is-${status}` : '']"
    :aria-disabled="disabled"
  >
    <input
      :value="modelValue"
      :disabled="disabled"
      @input="$emit('update:modelValue', $event.target.value)"
    />
  </div>
</template>
```
