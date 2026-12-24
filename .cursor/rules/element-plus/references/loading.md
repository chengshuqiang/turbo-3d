---
skill: element-plus
title: Loading
category: 反馈
names: [Loading]
summary: 加载态三形态：v-loading 指令、ElLoading.service 服务、局部遮罩，均需在 finally 复位
---

# `Loading`

> Element Plus（element-plus）· 分类：反馈 · [返回目录](../index.md)

## 用途

在数据请求期间给用户「正在处理」的视觉反馈，避免误以为页面卡死。Element Plus 提供三种形态：`v-loading` 指令（区域遮罩）、`ElLoading.service()`（手动控制实例）、以及对话框按钮上的 `:loading`。三者都只承担视觉反馈，不管理请求状态。

## 何时使用 / 何时不用

- 用：表格、卡片等局部区域首次加载或翻页时用 `v-loading`。
- 用：整个应用初始化、路由切换等需要全屏遮罩时用 `ElLoading.service({ fullscreen: true })`。
- 用：区域需要锁定滚动时用 `v-loading.lock` 修饰符。
- 不用：请求在 200ms 内返回的场景，遮罩会带来闪烁，改用 `Skeleton` 骨架屏。
- 不用：按钮内的一次性提交，直接用 `Button` 的 `:loading`，不要叠遮罩。

## 关键 API

| 属性 / 事件 / 插槽             | 说明与取值             | 默认值或注意事项                          |
| ------------------------------ | ---------------------- | ----------------------------------------- |
| `v-loading`                    | 绑定布尔值控制遮罩     | 只支持布尔，传对象不会生效                |
| `element-loading-text`         | 遮罩文案               | 建议写「加载中」以外的具体动作            |
| `element-loading-background`   | 遮罩背景色             | 默认半透明白，暗色主题需调整              |
| `element-loading-custom-class` | 自定义类名             | 用于单点覆写样式                          |
| `v-loading.lock`               | 锁滚动修饰符           | 锁定的是当前区域，不是整页                |
| `ElLoading.service(options)`   | 手动打开遮罩，返回实例 | 必须保存返回值并在 `finally` 调 `close()` |
| `fullscreen`                   | 服务式 API 全屏遮罩    | 默认 `false`，`true` 时忽略 `target`      |

## 使用规范

1. 请求的 `loading` 必须在 `finally` 中复位，`catch` 里遗漏会导致遮罩永久停留。
2. 指令只能绑布尔值，禁止 `v-loading="count"` 这类把数字当开关的写法。
3. 服务式 API 只在需要跨组件统一遮罩时使用，且必须 `try/finally` 关闭，禁止多处以不同实例重复打开。
4. 同一区域不要同时叠 `v-loading` 与 `Skeleton`，会出现双重占位与跳动。
5. 遮罩只覆盖数据区，不要把整个页面（含导航）盖住，否则用户无法切走。
6. 遮罩出现超过 300ms 仍无结果时，应补「取消」或超时提示，不要无限转圈。

## 反例

```vue
<!-- 错误：await 抛错后 loading 永远为 true，页面被遮罩卡死 -->
<script setup lang="ts">
const loading = ref(false)
async function fetchList() {
  loading.value = true
  const data = await api.list() // 失败即抛出，下一行不执行
  rows.value = data
  loading.value = false
}
</script>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

const loading = ref(false)
const rows = ref<{ id: string }[]>([])

async function fetchList() {
  loading.value = true
  try {
    // 真实项目：await api.list()
    rows.value = await new Promise((resolve) => setTimeout(() => resolve([{ id: '1' }]), 500))
  } finally {
    loading.value = false // 必须 finally，失败也能解锁
  }
}
</script>

<template>
  <!-- 仅遮罩表格区域，文案说明具体动作 -->
  <div v-loading="loading" element-loading-text="正在加载订单" class="table-wrap">
    <el-table :data="rows" row-key="id">
      <el-table-column prop="id" label="订单号" min-width="160" />
    </el-table>
  </div>
</template>
```
