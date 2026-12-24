---
skill: element-plus
title: Scrollbar
category: 数据展示
names: [Scrollbar]
summary: 统一风格的滚动容器，必须给定高度，内部不能再写 overflow auto
---

# `Scrollbar`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

包裹一块可滚动内容，用自绘的滚动条替代浏览器默认样式，视觉上与组件库保持一致，并能在任意浏览器 / 系统下表现统一。常用于侧栏、弹层长内容、代码块区域。

## 何时使用 / 何时不用

- 用：需要滚动条样式统一（暗色主题、窄滚动条、悬浮才显示）。
- 用：容器高度固定、内容可能溢出的区域（侧边菜单、日志面板）。
- 用：需要在代码里通过实例方法控制滚动位置（`setScrollTop`）。
- 不用：普通页面整体滚动，交给浏览器 / 布局容器即可。
- 不用：表格、虚拟列表等自带滚动容器，再加一层会出现双滚动条。

## 关键 API

| 属性 / 事件 / 插槽 | 说明或取值                                  | 默认值或注意事项                         |
| ------------------ | ------------------------------------------- | ---------------------------------------- |
| `height`           | 容器高度                                    | 不设且内容不超高时不会滚动               |
| `max-height`       | 最大高度                                    | 内容自适应但有上限时使用                 |
| `native`           | 使用原生滚动条                              | 默认 `false`；需要兼容特殊输入设备时开启 |
| `always`           | 滚动条常显                                  | 默认悬停显示，桌面端可设 `true`          |
| `min-size`         | 滚动条最小长度（px）                        | 默认 `20`，长列表建议保持                |
| `@scroll`          | 滚动回调 `({ scrollLeft, scrollTop })`      | 需要做吸顶 / 懒加载联动时使用            |
| `#default`         | 可滚动内容                                  | 内部禁止再设 `overflow: auto`            |
| 实例方法           | `setScrollTop` / `setScrollLeft` / `update` | 内容动态变化后调 `update()` 重新计算     |

## 使用规范

1. 必须给 `height` 或 `max-height`（或父级确定高度），否则容器被内容撑开，永远不出现滚动。
2. 内部禁止再写 `overflow: auto`，嵌套滚动会导致双滚动条与滚动事件混乱。
3. 内容动态增删（折叠展开、异步加载）后要调实例的 `update()`，否则滚动条尺寸不更新。
4. 用 `@scroll` 做触底加载时要节流，滚动事件触发频率极高。
5. 传给 `Scrollbar` 的内容必须是单一根节点，多根节点会导致 view 高度计算错误。
6. 移动端优先 `native`，自绘滚动条在触屏上体验不如原生惯性滚动。

## 反例

```vue
<!-- 错误：没有设置高度，内部又写了 overflow，出现双滚动条且外层层级失效 -->
<div class="panel" style="overflow: auto">
  <el-scrollbar>
    <div v-for="i in 100" :key="i">第 {{ i }} 行</div>
  </el-scrollbar>
</div>
```

## 示例

```vue
<script setup lang="ts">
import { nextTick, ref } from 'vue'

const scrollbarRef = ref()
const logs = ref<string[]>(Array.from({ length: 50 }, (_, i) => `日志 ${i + 1}`))

async function appendLog(text: string) {
  logs.value.push(text)
  await nextTick()
  // 内容变化后更新尺寸并滚到底部
  scrollbarRef.value?.update()
  scrollbarRef.value?.setScrollTop(999999)
}
</script>

<template>
  <!-- 必须给定高度，内部不要再写 overflow -->
  <el-scrollbar ref="scrollbarRef" height="320px" always>
    <div v-for="log in logs" :key="log" class="log-line">{{ log }}</div>
  </el-scrollbar>
</template>
```
