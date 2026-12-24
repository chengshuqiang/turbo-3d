---
skill: vue3
title: useSlots
category: 组合式：组件实例
names: [useSlots]
summary: 获取插槽对象，用于在脚本中判断某个插槽是否存在
---

# `useSlots`

> 返回目录：[index.md](../index.md)

## 用途

返回组件的插槽对象，可用于在脚本中判断某个插槽是否被父级提供，从而决定渲染分支。
属于组合式 API 中的组件实例工具，与 `defineSlots` 搭配可获得类型提示。

## 何时使用 / 何时不用

- 用：有插槽时渲染自定义内容，没有时渲染默认块。
- 用：需要根据插槽存在与否决定布局（如是否有右侧操作区）。
- 用：把插槽内容取出后重新排列或包装。
- 不用：模板里直接写 `<slot>` 并给默认内容即可，无需判断。
- 不用：只需要插槽参数类型，用 `defineSlots`。

## 签名与返回值

```ts
useSlots(): Record<string, Slot | undefined>
```

返回插槽对象，键为插槽名；每个值是返回 `VNode[]` 的函数，未提供时为 `undefined`。

| 参数 / 选项 | 类型                                | 说明与默认值           |
| ----------- | ----------------------------------- | ---------------------- |
| 入参        | 无                                  | 无参数                 |
| 返回值      | `Record<string, Slot \| undefined>` | 含 `default`、具名插槽 |
| 是否响应式  | 否                                  | 每次渲染重新获取才准确 |

## 使用规范

1. 必须在 `setup` 同步执行期调用，其他时机没有活动实例。
2. 判断存在性用 `!!slots.header`，不要调用后判空数组，空插槽也可能返回空数组。
3. 插槽对象不是响应式的，不要在 `watch` 里依赖它，需要在渲染函数中现取。
4. 不要在模块作用域缓存 `slots`，会造成组件间串值。
5. 调用插槽函数必须在渲染上下文中，放入异步回调可能产生警告。
6. 与 `defineSlots` 配合可让插槽键与参数获得类型检查。

## 反例

```ts
// 错误：在模块级缓存 slots，多个组件实例共享同一份
const slots = useSlots()

// 错误：把插槽函数放到延迟回调里调用，渲染上下文已失效
setTimeout(() => slots.default?.(), 0)
```

## 示例

```vue
<script setup lang="ts">
const slots = useSlots()

// 声明类型，配合 useSlots 获得键名与参数提示
defineSlots<{ default?: () => any; actions?: () => any }>()

const hasActions = !!slots.actions
</script>

<template>
  <section class="panel">
    <div class="panel__body"><slot>暂无内容</slot></div>
    <!-- 只有父级提供了 actions 才渲染该区域 -->
    <footer v-if="hasActions" class="panel__foot"><slot name="actions" /></footer>
  </section>
</template>
```
