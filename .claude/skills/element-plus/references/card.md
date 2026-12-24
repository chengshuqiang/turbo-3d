---
skill: element-plus
title: Card
category: 数据展示
names: [Card]
summary: 内容区块容器，header 插槽放标题与操作，后台统一 shadow 与内边距
---

# `Card`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

把一块相关内容（表单、表格、图表）放进带边框、圆角、可选阴影的容器里，让页面有清晰的分区层级。`header` 插槽承担标题与右侧操作，`footer` 放汇总或次要操作。

## 何时使用 / 何时不用

- 用：后台页面里的功能区块（基础信息、筛选区、图表区）。
- 用：需要在区块右上角放「刷新 / 导出 / 新增」等局部操作。
- 用：卡片式列表（每张卡片一个对象）。
- 不用：只是需要分隔线，用 `Divider`。
- 不用：整页容器本身，用 `Layout` 的 `Container` / `Main`，`Card` 是内容级容器。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                   | 默认值或注意事项                      |
| ------------------ | ---------------------------- | ------------------------------------- |
| `header`           | 标题文案                     | 也可用 `#header` 插槽完全自定义       |
| `footer`           | 底部文案                     | 也可用 `#footer` 插槽                 |
| `shadow`           | `always` / `hover` / `never` | 默认 `always`，后台列表区建议 `never` |
| `body-style`       | 内容区样式对象               | 用于局部调整内边距，避免覆盖内部类    |
| `body-class`       | 内容区类名                   | 需要多套内边距时使用                  |
| `#header`          | 头部区域（标题 + 操作）      | 操作按钮靠右，主次分明                |
| `#default`         | 主体内容                     | 表格放这里时注意溢出与滚动            |

## 使用规范

1. 后台页面内统一 `shadow="never"`，只在卡片式列表（可悬浮）用 `hover`，全站混用会显得杂乱。
2. `#header` 里主操作放最右，超过 2 个操作改用「更多」下拉，避免头部拥挤。
3. 禁止直接写 `.el-card__body { padding: 0 }` 覆盖内部类，改用 `body-style` 或 `body-class`。
4. 卡片内放表格时必须让表格自身横向滚动，不要让卡片撑破父容器。
5. 同页多个 `Card` 的头部高度、字号必须一致，否则视觉层级混乱。
6. 需要可点击整卡跳转时，用 `<router-link>` 包裹并给足键盘焦点样式，不要只绑 `@click`。

## 反例

```vue
<!-- 错误：直接覆盖内部类改内边距，升级后样式易碎 -->
<style scoped>
:deep(.el-card__body) {
  padding: 0;
}
</style>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

const loading = ref(false)

async function refresh() {
  loading.value = true
  try {
    // 真实项目：await fetchData()
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <!-- 后台统一 never 阴影，头部右侧放操作 -->
  <el-card shadow="never" :body-style="{ padding: '16px' }">
    <template #header>
      <div class="card-head">
        <span>近 7 日订单</span>
        <el-button link type="primary" :loading="loading" @click="refresh">刷新</el-button>
      </div>
    </template>
    <div v-loading="loading" class="chart-slot">图表占位</div>
  </el-card>
</template>
```
