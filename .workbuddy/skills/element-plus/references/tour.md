---
skill: element-plus
title: Tour
category: 数据展示
names: [Tour]
summary: 新手引导分步高亮，steps 的 target 必须是已挂载元素，异步渲染需等 nextTick
---

# `Tour`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

按顺序高亮页面上的元素，并在旁边显示说明气泡，引导新用户熟悉功能。视觉上是一层遮罩 + 挖空的目标区域 + 带「上一步 / 下一步 / 结束」的气泡。

## 何时使用 / 何时不用

- 用：新功能上线后的首次使用引导（3~6 步）。
- 用：复杂后台的首次进入教学，需要逐步指向具体按钮。
- 用：需要用户的引导进度可恢复（自己记录 `v-model` 索引）。
- 不用：一次性说明多条规则，用 `Alert` 或帮助文档。
- 不用：需要用户完成操作才能继续，用 `ElMessageBox` + 校验，`Tour` 不强制。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                       | 默认值或注意事项                                        |
| ------------------ | -------------------------------- | ------------------------------------------------------- |
| `v-model`          | 当前步骤索引                     | 从 `0` 开始，`-1` 或关闭时表示未启动                    |
| `steps`            | 步骤数组                         | 每项含 `target` / `title` / `description` / `placement` |
| `steps.target`     | 目标元素                         | 支持元素、选择器字符串或返回元素的函数                  |
| `show-arrows`      | 显示上一步 / 下一步              | 默认 `true`                                             |
| `mask`             | 是否显示遮罩                     | 遮罩可聚焦引导而非页面其他部分                          |
| `@finish`          | 最后一步点完成后触发             | 在此记录「已引导」状态                                  |
| `@change`          | 步骤切换 `(current)`             | 可用于埋点或按需加载目标内容                            |
| `#default`         | 自定义气泡内容 `{ step, index }` | 需要放按钮或富内容时使用                                |

## 使用规范

1. `steps.target` 必须是已挂载且可见的 DOM，异步渲染的内容要 `await nextTick()` 后再启动引导。
2. 步骤控制在 3~6 步，超过 6 步用户会直接跳过，应精简或拆成帮助文档。
3. 必须在 `@finish` 与关闭时持久化「已看过」标记，否则每次进入都会重新弹。
4. `target` 优先用函数返回 `ref.value`，避免选择器字符串在多个相同类名时指向错误元素。
5. 每步文案要说清「这是什么、能做什么」，只写功能名没有引导价值。
6. 引导期间不要触发页面请求或路由跳转，目标元素消失会导致气泡错位悬浮。

## 反例

```vue
<!-- 错误：数据还在加载就启动引导，目标元素不存在，气泡定位到左上角 -->
<el-tour v-model="current" :steps="steps" />
<!-- steps 里的 target 指向异步渲染的按钮 -->
```

## 示例

```vue
<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'

const GUIDE_KEY = 'order-list-guide-done'
const current = ref(-1)
const searchRef = ref<HTMLElement>()
const tableRef = ref<HTMLElement>()

const steps = [
  { target: () => searchRef.value!, title: '筛选订单', description: '按状态、时间范围快速过滤。' },
  { target: () => tableRef.value!, title: '批量操作', description: '勾选多行后可批量导出或关闭。' },
]

async function startGuide() {
  await nextTick() // 等目标元素挂载完成
  current.value = 0
}

onMounted(() => {
  if (!localStorage.getItem(GUIDE_KEY)) startGuide()
})

function onFinish() {
  localStorage.setItem(GUIDE_KEY, '1') // 记录已引导，避免重复打扰
  current.value = -1
}
</script>

<template>
  <div ref="searchRef">筛选区</div>
  <div ref="tableRef">表格区</div>
  <el-tour v-model="current" :steps="steps" @finish="onFinish" />
</template>
```
