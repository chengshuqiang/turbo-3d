---
skill: ant-design-vue
title: Card
category: 数据展示 Data Display
names: [Card]
summary: 通用区块容器，title 写标题、extra 放右上操作、loading 占位，卡片间距由父级布局统一控制。
---

# `Card`

> 返回目录：[index.md](../index.md)

## 用途

把一组相关信息包进带边框的容器，形成清晰的信息分区，解决页面层次混乱的问题。视觉上是白底圆角矩形，可选标题栏、封面与底部操作区。

## 何时使用 / 何时不用

- 用：仪表盘指标块、详情分组、列表卡片化展示。
- 用：需要在标题右侧放操作按钮（`extra`）。
- 不用：只为分隔两块内容，改用 `Divider` 更轻量。
- 不用：需要多字段对比，改用 `Table`。

## 关键 API

| 属性 / 事件 / 插槽    | 说明与取值          | 默认值或注意事项     |
| --------------------- | ------------------- | -------------------- |
| `title`               | 卡片标题            | 也可用 `#title` 插槽 |
| `extra`               | 右上角操作区        | 也可用 `#extra` 插槽 |
| `loading`             | 布尔，显示骨架占位  | 请求期间开启         |
| `hoverable`           | 布尔，悬停浮起      | 整卡可点击时才开     |
| `size`                | `default` / `small` | 密集列表用 `small`   |
| `#cover` / `#actions` | 封面 / 底部操作区   | 封面常配 `Image`     |

## 使用规范

1. 按需引入 `import { Card } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 卡片间距由父级 `Row` 的 `gutter` 或 `Space` 控制，不要在卡片上写 `margin`。
3. 可点击整卡时把交互放在内部链接或按钮上，`hoverable` 只做视觉反馈。
4. 边框相关属性版本差异较大（如 `bordered` 与 `variant`），以安装版本类型提示为准。
5. 不要在卡片内再嵌多层卡片，两层以上改用 `Descriptions` 或 `Tabs`。
6. 标题过长要截断并加 `Tooltip`，避免标题栏换行撑高。

## 反例

```vue
<!-- 错误：用卡片 margin 拼间距，标题过长也不处理 -->
<a-card title="很长的标题会换行导致卡片高度不齐，需要截断处理" style="margin-bottom: 16px" />
```

## 示例

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Card } from 'ant-design-vue'

const loading = ref(true)
const data = ref({ total: 0 })

// loading 由请求状态驱动，避免内容闪动
onMounted(async () => {
  const res = await fetch('/api/stat')
  data.value = await res.json()
  loading.value = false
})
</script>

<template>
  <a-card title="本月订单" :loading="loading">
    <template #extra><a href="/orders">全部</a></template>
    <a-statistic :value="data.total" />
  </a-card>
</template>
```
