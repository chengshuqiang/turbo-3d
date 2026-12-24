---
skill: element-plus
title: Affix
category: 导航
names: [Affix]
summary: 吸顶/吸底的操作条与工具栏容器，:offset 对齐固定页头高度，滚动后保持可见
---

# `Affix`

> Element Plus（element-plus）· 分类：导航 · [返回目录](../index.md)

## 用途

把一块内容（工具栏、操作条、侧边目录）在页面滚动到阈值后固定到视口边缘，解决长页面中关键操作滚出屏幕的问题。它本身不改变内容外观，只在阈值前后切换固定定位，并自动插入占位元素避免页面跳动。

## 何时使用 / 何时不用

- 用：详情页、长表单底部的「保存 / 取消」操作条需要常驻可见。
- 用：列表页筛选工具栏在滚动后仍要能继续调整条件。
- 用：侧边目录、批量操作条吸顶，`:offset` 与固定页头高度一致。
- 不用：整页固定侧边导航，改用 `Layout` 的 `Aside` 做固定布局。
- 不用：只是想让元素粘住，原生 `position: sticky` 更轻量，无需 JS 监听滚动。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                      | 默认值或注意事项                              |
| ------------------ | ------------------------------- | --------------------------------------------- |
| `offset`           | 触发固定的阈值（px）            | 默认 `0`；有固定页头时必须设为页头高度        |
| `position`         | `top` / `bottom`                | 默认 `top`，底部固定用于操作条                |
| `target`           | 滚动容器选择器（字符串）        | 默认监听 window；内部滚动区必须显式传         |
| `z-index`          | 固定后的层级                    | 默认 `100`；不要超过弹层层级，避免盖住 Dialog |
| `@change`          | 固定状态变化 `(fixed: boolean)` | 可用于切换阴影、背景色                        |
| `#default`         | 被固定的内容                    | 只能有一个根节点，多根节点占位高度会算错      |

## 使用规范

1. 禁止在祖先链上使用 `overflow: hidden`，否则 `position: fixed` 的参照系改变、吸顶失效。
2. `:offset` 必须等于固定页头（或顶栏）实际高度，写死 0 会被页头遮挡。
3. 内容放在页面内某个滚动容器时，必须传 `target` 选择器，不能依赖 window。
4. `:z-index` 保持低于弹层基础层级，避免吸顶条盖住 `Dialog` / `Drawer`。
5. 禁止在插槽内再手动写 `position: fixed`，会与组件自身计算冲突导致抖动。
6. 只在确需长期可见时使用；普通内容分隔用 `Divider`，避免遮挡正文。

## 反例

```vue
<!-- 错误：祖先 overflow: hidden 导致吸顶失效，且 offset 未对齐页头 -->
<div style="overflow: hidden">
  <el-affix :offset="0">
    <el-button type="primary">保存</el-button>
  </el-affix>
</div>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

const submitting = ref(false)
const fixed = ref(false)

function onSave() {
  submitting.value = true
  // 真实项目在这里 await 接口，并在 finally 复位
  setTimeout(() => (submitting.value = false), 800)
}
</script>

<template>
  <!-- offset 与 60px 高的固定页头保持一致 -->
  <el-affix :offset="60" :z-index="10" @change="fixed = $event">
    <div :class="['toolbar', { 'is-fixed': fixed }]">
      <span>共 128 条待处理记录</span>
      <el-button type="primary" :loading="submitting" @click="onSave">批量保存</el-button>
    </div>
  </el-affix>
</template>
```
