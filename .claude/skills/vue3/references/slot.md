---
skill: vue3
title: slot
category: 内置组件
names: [Slot, <slot>]
summary: 声明内容分发出口，支持具名插槽、作用域传参与默认内容
---

# `Slot` / `<slot>`

> 返回目录：[index.md](../index.md)

## 用途

在子组件模板中声明内容占位出口，把父组件传入的模板片段渲染到指定位置。
属于内置组件，配合 `v-slot` 使用；通过 `v-bind` 可把内部数据作为作用域参数暴露给父级。

## 何时使用 / 何时不用

- 用：布局组件需要父级决定局部内容（卡片头部、操作区）。
- 用：表格、下拉框需要把行渲染逻辑交给使用方。
- 用：需要提供合理默认内容，父级不传也能正常显示。
- 不用：只是传一段固定文本，用 props 更简单。
- 不用：数据结构完全由子组件决定且无差异化需求，硬编码即可。

## 签名与返回值

```vue
<slot />
<!-- 默认插槽 -->
<slot name="header" />
<!-- 具名插槽 -->
<slot :item="item" :index="i">默认内容</slot>
<!-- 作用域插槽 -->
```

无返回值；`<slot>` 标签之间的内容仅在父级未提供该插槽时渲染。

| 参数 / 选项 | 类型     | 说明与默认值                              |
| ----------- | -------- | ----------------------------------------- |
| `name`      | `string` | 插槽名，省略为 `default`                  |
| 作用域参数  | 任意     | 通过 `v-bind` 传给父级，如 `:item="item"` |
| 默认内容    | 模板片段 | 父级未提供该插槽时渲染                    |

## 使用规范

1. 具名插槽名用 kebab-case，模板中 `#user-info` 与 `v-slot:userInfo` 都能命中。
2. 作用域参数只读，父级不要修改插槽 props，需要变更时通过事件回传。
3. 一定要提供默认内容，避免父级漏传时出现空白区域。
4. 判断插槽是否存在用 `useSlots()` 或 `$slots`，不要用 `v-if` 猜。
5. 插槽内的 `v-for` 在父级作用域执行，子组件无法控制其渲染时机。
6. 插槽内容无法直接访问子组件私有状态，只能通过作用域参数获取。

## 反例

```vue
<!-- 错误：在插槽上写 v-model，作用域参数不能双向绑定 -->
<slot :value="modelValue" v-model="modelValue" />
<!-- 错误：没有默认内容，父级漏传时布局塌陷 -->
<slot name="footer" />
```

## 示例

```vue
<!-- BaseCard.vue：具名插槽 + 作用域参数 + 默认兜底 -->
<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <section class="card">
    <header class="card__head">
      <!-- 父级不传时渲染默认标题，并把 title 作为作用域参数暴露 -->
      <slot name="header" :title="title">{{ title }}</slot>
    </header>
    <div class="card__body"><slot>暂无内容</slot></div>
    <footer class="card__foot"><slot name="footer" /></footer>
  </section>
</template>
```
