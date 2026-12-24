---
skill: vue3
title: withDefaults
category: SFC 宏
names: [withDefaults]
summary: 为类型式 defineProps 补充默认值，对象与数组需使用工厂函数
---

# `withDefaults`

> 返回目录：[index.md](../index.md)

## 用途

在使用类型声明式 `defineProps` 时补充 props 默认值，是编译期的类型辅助宏。
属于 SFC 编译宏，只与类型声明式 props 搭配，运行时声明式直接在选项里写 `default` 即可。

## 何时使用 / 何时不用

- 用：`defineProps<Props>()` 需要给可选 prop 一个默认值。
- 用：数组、对象类型 prop 需要默认空集合。
- 用：布尔 prop 需要区分「未传」与「传 false」。
- 不用：运行时声明式 `defineProps({ size: { default: 'md' } })`，直接写即可。
- 不用：只需要类型标注而不需要默认值，单独 `defineProps` 就够了。

## 签名与返回值

```ts
const props = withDefaults(defineProps<Props>(), { size: 'md', tags: () => [] })
```

返回与 `defineProps` 相同的只读 `props` 对象，默认值由编译器注入。

| 参数 / 选项     | 类型             | 说明与默认值                       |
| --------------- | ---------------- | ---------------------------------- |
| `defineProps()` | `Props`          | 必须作为第一个参数传入             |
| 默认值对象      | `Partial<Props>` | 键必须是已声明的 prop              |
| 对象/数组默认值 | `() => T`        | 必须用工厂函数，避免实例间共享引用 |

## 使用规范

1. 只能包裹类型声明式 `defineProps`，运行时声明式使用会报错。
2. 对象与数组默认值必须写成工厂函数，直接写 `[]` 会让所有实例共享同一引用。
3. 默认值对象的键必须在 props 类型里存在，多写会编译报错。
4. 布尔 prop 默认 `false`，需要区分未传时用 `default: undefined` 而不是 `false`。
5. `undefined` 是有效默认值，用于表达「未提供」，不要用 `null` 混淆语义。
6. 默认值表达式在编译期处理，无法引用 `setup` 中的变量，只能使用字面量或导入常量。

## 反例

```ts
// 错误：对象默认值直接写，多个组件实例共享同一个数组
withDefaults(defineProps<{ tags?: string[] }>(), { tags: [] })

// 错误：给未被声明的 prop 设置默认值
withDefaults(defineProps<{ size?: string }>(), { color: 'red' })
```

## 示例

```vue
<script setup lang="ts">
interface Props {
  size?: 'sm' | 'md'
  tags?: string[]
  meta?: Record<string, string>
  disabled?: boolean
}

// 对象与数组必须用工厂函数返回新实例
const props = withDefaults(defineProps<Props>(), {
  size: 'md',
  tags: () => [],
  meta: () => ({}),
  disabled: false,
})
</script>

<template>
  <div :class="`box box--${props.size}`" :data-tags="props.tags.length">
    <slot />
  </div>
</template>
```
