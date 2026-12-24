---
skill: vue3
title: KeepAlive
category: 内置组件
names: [KeepAlive]
summary: 缓存组件实例避免反复销毁重建，保留页面状态与滚动位置
---

# `KeepAlive`

> 返回目录：[index.md](../index.md)

## 用途

把内部组件实例缓存起来，切走时只触发失活而不销毁，切回时复用原来的状态与 DOM。
属于内置组件，常与 `<component :is>`、路由出口配合，解决列表页返回后筛选条件丢失的问题。

## 何时使用 / 何时不用

- 用：列表页与详情页来回切换，需保留筛选、分页与滚动位置。
- 用：标签页式界面，多个面板需保留各自表单状态。
- 用：步骤表单前进后退，需保留已填内容。
- 不用：页面数据必须每次刷新，缓存会带来陈旧数据。
- 不用：组件持有大量 DOM 或图表实例且数量不可控，容易内存膨胀。

## 签名与返回值

```vue
<KeepAlive :include="['UserList']" :exclude="['Login']" :max="10">
  <component :is="current" />
</KeepAlive>
```

无返回值；被缓存组件切换时触发 `onDeactivated` / `onActivated`，首次进入仍会 `onMounted`。

| 参数 / 选项 | 类型                           | 说明与默认值                                  |
| ----------- | ------------------------------ | --------------------------------------------- |
| `include`   | `string \| RegExp \| string[]` | 只缓存名称匹配的组件，匹配组件 `name`         |
| `exclude`   | `string \| RegExp \| string[]` | 排除匹配组件，优先级高于 `include`            |
| `max`       | `number \| string`             | 最多缓存实例数，超出按 LRU 淘汰，建议显式设置 |

## 使用规范

1. 被缓存组件必须有稳定 `name`（`<script setup>` 中用 `defineOptions({ name })`），否则 `include` 匹配不到。
2. 必须设置 `max`，默认无上限，长期使用会让缓存实例与 DOM 持续增长。
3. 数据刷新放 `onActivated`，不要只依赖 `onMounted`，后者只执行一次。
4. 轮询、动画、WebSocket 在 `onDeactivated` 暂停，回到页面时在 `onActivated` 恢复。
5. 定时器仍需在 `onUnmounted` 清理，`onDeactivated` 不等于销毁。
6. 路由场景用 `<router-view v-slot>` 包裹，避免缓存到路由容器本身。

## 反例

```vue
<!-- 错误：没有 max，缓存实例无限增长 -->
<KeepAlive><component :is="current" /></KeepAlive>

<!-- 错误：include 写文件名，组件实际 name 不同，缓存不生效 -->
<KeepAlive :include="['user-list']"><UserList /></KeepAlive>
```

## 示例

```vue
<script setup lang="ts">
import { onActivated, onDeactivated, onUnmounted, ref } from 'vue'
import UserList from './UserList.vue'

const current = ref(UserList)
let timer: number | undefined

onActivated(() => {
  // 每次从缓存恢复都刷新一次数据
  timer = window.setInterval(refresh, 30_000)
})
onDeactivated(() => {
  // 离开页面暂停轮询，避免后台空转
  window.clearInterval(timer)
  timer = undefined
})
onUnmounted(() => window.clearInterval(timer))
</script>

<template>
  <KeepAlive :include="['UserList']" :max="5">
    <component :is="current" />
  </KeepAlive>
</template>
```
