---
skill: ant-design-vue
title: Tour
category: 数据展示 Data Display
names: [Tour]
summary: 新手引导用 open 配 steps，target 必须是已挂载元素，引导完成要持久化标记避免反复弹出。
---

# `Tour`

> 返回目录：[index.md](../index.md)

## 用途

按顺序高亮页面上的多个位置并解释功能，解决新功能上手成本高的问题。视觉上是带箭头的气泡卡片加遮罩挖孔。

## 何时使用 / 何时不用

- 用：新版本功能发布的引导。
- 用：复杂表单或看板首次使用的分步说明。
- 不用：只说明一个点，改用 `Tooltip` 或 `Popover`。
- 不用：需要用户填写内容的流程，改用分步 `Modal` 表单。

## 关键 API

| 属性 / 事件 / 插槽   | 说明与取值                            | 默认值或注意事项       |
| -------------------- | ------------------------------------- | ---------------------- |
| `open`               | 是否显示，配 `v-model:open`           | 结束需置 `false`       |
| `current`            | 当前步骤索引，配 `v-model:current`    | 从 0 开始              |
| `steps`              | 含 `target` / `title` / `description` | 建议同时给 `placement` |
| `target`             | 返回目标元素的函数                    | 元素必须已渲染         |
| `mask`               | 布尔，是否显示遮罩                    | 聚焦讲解时开启         |
| `@finish` / `@close` | 完成 / 关闭回调                       | 在此写已读标记         |

## 使用规范

1. 按需引入 `import { Tour } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `target` 返回的元素必须已挂载，`v-if` 控制时先渲染再打开引导。
3. 在 `@finish` 中写入已读标记（本地或服务端），防止反复弹出。
4. 步骤控制在 3~5 步，每步只讲一个要点，避免技术术语。

## 反例

```vue
<!-- 错误：target 指向 v-if 尚未渲染的节点，气泡位置错乱 -->
<a-tour
  v-model:open="open"
  :steps="[{ target: () => document.querySelector('#btn')!, title: '新建' }]"
/>
<a-button v-if="ready" id="btn">新建</a-button>
```

## 示例

```vue
<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { Tour } from 'ant-design-vue'

const open = ref(false)
const ready = ref(false)
const steps = [
  {
    // 元素需已挂载，返回 null 时该步会被跳过
    target: () => document.querySelector('#create-btn') as HTMLElement,
    title: '从这里新建',
    description: '点击即可创建第一条记录',
  },
]
const start = async () => {
  ready.value = true
  await nextTick()
  open.value = true
}
const onFinish = () => {
  open.value = false
  localStorage.setItem('tour-done', '1')
}
</script>

<template>
  <a-button v-if="ready" id="create-btn" type="primary">新建</a-button>
  <a-button v-else @click="start">开始引导</a-button>
  <a-tour v-model:open="open" :steps="steps" mask @finish="onFinish" @close="open = false" />
</template>
```
