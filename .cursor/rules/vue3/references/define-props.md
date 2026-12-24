---
skill: vue3
title: defineProps
category: SFC 宏
names: [defineProps]
summary: 声明组件 props 及其类型，是 script setup 中接收父级数据的唯一方式
---

# `defineProps`

> 返回目录：[index.md](../index.md)

## 用途

在 `<script setup>` 中声明组件接收的 props，并拿到只读的 `props` 对象。
属于 SFC 编译宏，类型声明会同时用于运行时校验与 TypeScript 推导，默认值需配合 `withDefaults`。

## 何时使用 / 何时不用

- 用：组件需要接收父级数据，且要类型提示与运行时校验。
- 用：需要给 props 设置默认值、必填与自定义校验。
- 用：需要把单个 prop 转成 ref 传给 composable。
- 不用：需要双向绑定，优先用 `defineModel`。
- 不用：需要跨多层传数据，用 `provide/inject` 或状态库。

## 签名与返回值

```ts
const props = defineProps<{ id: string; size?: 'sm' | 'md' }>()
const props = defineProps(['id', 'size']) // 运行时数组形式
```

返回 `props` 对象，只读；模板中可直接按名字使用，无需写 `props.`。

| 参数 / 选项 | 类型                                       | 说明与默认值                          |
| ----------- | ------------------------------------------ | ------------------------------------- |
| 类型声明    | `interface` / 字面量类型                   | 推荐写法，支持可选与联合类型          |
| 运行时声明  | `{ id: { type: String, required: true } }` | 需要复杂校验时使用                    |
| 默认值      | —                                          | 类型声明式必须配 `withDefaults`       |
| 布尔 prop   | `boolean`                                  | 未传时按 `false` 处理（布尔类型转换） |

## 使用规范

1. props 只读，子组件禁止赋值，派生用 `computed`，改值走事件或 `defineModel`。
2. 类型声明式不能直接写默认值，必须用 `withDefaults` 包裹。
3. 解构 props 会丢失响应性；3.5+ 支持响应式解构，低版本请用 `toRef` / `toRefs`，以安装版本为准。
4. 对象与数组默认值要用工厂函数，否则多个实例共享同一引用。
5. 布尔 prop 不传时为 `false`，需要区分「未传」与「传 false」时用 `default: undefined`。
6. props 名用 camelCase，模板中可用 kebab-case；不要用保留字或与内置属性冲突的名字。
7. 避免 `any` 与过深嵌套类型，复杂结构抽成 `interface` 并导出复用。

## 反例

```ts
// 错误：直接修改 props，开发期告警且不生效
props.size = 'lg'

// 错误：解构后当作响应式值使用，后续变化不反映
const { id } = defineProps<{ id: string }>()
```

## 示例

```vue
<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  id: string
  size?: 'sm' | 'md'
  tags?: string[]
  disabled?: boolean
}
// 类型声明 + 默认值，对象/数组默认值必须用工厂函数
const props = withDefaults(defineProps<Props>(), {
  size: 'md',
  tags: () => [],
  disabled: false,
})

// 派生值用 computed，不要直接改 props
const label = computed(() => props.id.trim().toUpperCase())
</script>

<template>
  <span :class="`tag tag--${props.size}`">{{ label }}</span>
</template>
```
