---
skill: vue3
title: defineSlots
category: SFC 宏
names: [defineSlots]
summary: 声明插槽名与作用域参数类型，为父级使用提供类型提示
---

# `defineSlots`

> 返回目录：[index.md](../index.md)

## 用途

在 `<script setup>` 中声明组件支持的插槽及其作用域参数类型，让父级模板获得补全与校验。
属于 SFC 编译宏（Vue 3.3+），仅提供类型信息，不改变运行时行为。

## 何时使用 / 何时不用

- 用：组件对外提供多个具名插槽，需要类型提示。
- 用：作用域插槽需要把内部数据以类型安全的方式暴露给父级。
- 用：编写组件库，希望使用方在模板中获得参数提示。
- 不用：只做运行时判断插槽是否存在，用 `useSlots()`。
- 不用：只有默认插槽且无参数，声明收益很小。

## 签名与返回值

```ts
const slots = defineSlots<{
  default?: (props: { item: Item }) => any
  header?: () => any
}>()
```

返回 `slots` 对象，与 `useSlots()` 等价，可用于判断插槽是否存在。

| 参数 / 选项 | 类型                        | 说明与默认值                       |
| ----------- | --------------------------- | ---------------------------------- |
| 插槽声明    | `{ 名称?: (props) => any }` | 可选插槽加 `?`，返回值统一写 `any` |
| 返回值      | `Slots`                     | 与 `useSlots()` 相同               |
| 运行时影响  | 无                          | 仅类型声明，不做运行时校验         |

## 使用规范

1. 返回值类型必须写 `any`，写 `VNode[]` 会导致父级模板类型报错。
2. 可选插槽要加 `?`，否则父级不传时类型会要求必须提供。
3. 它不做运行时校验，父级传了未声明的插槽也不会报错，别把它当校验手段。
4. 作用域参数类型要与 `<slot :item="...">` 实际绑定保持一致，否则类型提示错误。
5. 需要判断插槽存在时，用返回的 `slots` 对象而不是 `$slots`。
6. 组件名与插槽名都用 kebab-case 书写，与模板 `#user-info` 风格统一。

## 反例

```ts
// 错误：返回值写成 VNode[]，父级模板使用该插槽时类型报错
const slots = defineSlots<{ default: (p: { item: Item }) => VNode[] }>()

// 错误：以为定义后能对未声明的插槽做运行时拦截
```

## 示例

```vue
<script setup lang="ts">
interface Item {
  id: string
  name: string
}

const slots = defineSlots<{
  default?: (props: { item: Item }) => any
  empty?: () => any
}>()

const props = defineProps<{ items: Item[] }>()
</script>

<template>
  <ul v-if="props.items.length">
    <li v-for="item in props.items" :key="item.id">
      <!-- 作用域参数与声明的类型保持一致 -->
      <slot :item="item">{{ item.name }}</slot>
    </li>
  </ul>
  <!-- 用 slots 对象判断是否存在，而非 $slots -->
  <slot v-else name="empty">暂无数据</slot>
</template>
```
