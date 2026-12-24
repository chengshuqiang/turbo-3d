---
skill: element-plus
title: v-loading
category: 指令与服务式 API
names: [v-loading]
summary: 区域加载遮罩指令，绑布尔值控制，文案用 element-loading-text，锁滚动加 .lock
---

# `v-loading`

> Element Plus（element-plus）· 分类：指令与服务式 API · [返回目录](../index.md)

## 用途

给某个 DOM 区域盖一层半透明遮罩 + 转圈，表示「这块内容正在加载」，并阻止用户与未就绪的内容交互。它绑定的是纯布尔值，是最常用的加载反馈方式。

## 何时使用 / 何时不用

- 用：表格、卡片、列表等局部区域的数据请求。
- 用：需要阻止用户在加载期间点击区域内的按钮。
- 用：需要锁定该区域滚动时加 `.lock` 修饰符。
- 不用：首屏结构性加载，用 `Skeleton` 更贴近最终布局。
- 不用：按钮内的一次性提交，用 `Button` 的 `:loading`；全屏遮罩用 `ElLoading.service`。

## 关键 API

| 属性 / 事件 / 插槽             | 说明与取值             | 默认值或注意事项                      |
| ------------------------------ | ---------------------- | ------------------------------------- |
| `v-loading`                    | 布尔值                 | 只能绑布尔，传数字 / 对象不生效       |
| `element-loading-text`         | 遮罩文案               | 写清具体动作                          |
| `element-loading-background`   | 遮罩背景色             | 暗色主题需调整，默认半透明白          |
| `element-loading-spinner`      | 自定义加载图标类名     | 一般无需修改                          |
| `element-loading-custom-class` | 自定义类名             | 单点样式覆写                          |
| `.lock` 修饰符                 | 锁定该区域滚动         | 只锁当前区域，不锁整页                |
| `.fullscreen` 修饰符           | 全屏遮罩               | 与 `ElLoading.service` 的全屏效果一致 |
| 位置                           | 必须写在有尺寸的元素上 | 元素无高度时遮罩不可见                |

## 使用规范

1. 请求的 `loading` 必须在 `finally` 中复位，`catch` 遗漏会让遮罩永久停留。
2. 指令只能绑布尔值，禁止写 `v-loading="count"` 之类把数字当开关。
3. 遮罩只覆盖数据区，不要盖住导航与页头，否则用户无法切走页面。
4. 同一区域不要重复绑定，也不要与 `Skeleton` 同时使用，会出现双层占位。
5. 元素必须有尺寸（高度或内容），空容器上使用遮罩会看不见。
6. 遮罩只是为了交互反馈，不能代替错误处理：失败后必须切到错误态并提示重试。

## 反例

```vue
<!-- 错误：await 抛出后 loading 一直为 true；且绑在了没有高度的空 div 上 -->
<div v-loading="loading"></div>
<script setup lang="ts">
const loading = ref(false)
async function fetchList() {
  loading.value = true
  rows.value = await api.list() // 失败直接抛出
  loading.value = false
}
</script>
```

## 示例

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue'

const loading = ref(false)
const rows = ref<{ id: string }[]>([])
const error = ref('')

async function fetchList() {
  loading.value = true
  error.value = ''
  try {
    rows.value = await api.list() // 真实请求
  } catch {
    error.value = '加载失败，请重试' // 失败要有明确出口
  } finally {
    loading.value = false // 任何路径都复位
  }
}

onMounted(fetchList)
</script>

<template>
  <div v-loading="loading" element-loading-text="正在加载订单" class="table-wrap">
    <el-alert v-if="error" type="error" :title="error" show-icon @close="fetchList" />
    <el-table :data="rows" row-key="id">
      <el-table-column prop="id" label="订单号" min-width="160" />
    </el-table>
  </div>
</template>

<style scoped>
.table-wrap {
  min-height: 200px; /* 遮罩需要可见的区域 */
}
</style>
```
