---
skill: ant-design-vue
title: Spin
category: 反馈 Feedback
names: [Spin]
summary: 局部加载用 spinning 包裹内容区，配 delay 避免快速请求闪烁，状态必须在 finally 里复位。
---

# `Spin`

> 返回目录：[index.md](../index.md)

## 用途

在等待异步数据或提交时给出「正在处理」的反馈，解决用户不知系统是否在工作的问题。视觉上是旋转的加载图标，可带文字说明。

## 何时使用 / 何时不用

- 用：局部区域刷新（筛选后的列表、卡片内容）。
- 用：需要遮罩锁定某个区块的操作。
- 不用：首屏需要保持布局稳定，改用 `Skeleton`。
- 不用：表格加载，直接用 `Table` 的 `:loading`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                    | 默认值或注意事项     |
| ------------------ | ----------------------------- | -------------------- |
| `spinning`         | 布尔，是否加载中              | 必须绑定真实请求状态 |
| `size`             | `small` / `default` / `large` | 内联小尺寸用 `small` |
| `tip`              | 加载文案                      | 仅在包裹模式下显示   |
| `delay`            | 延迟显示毫秒数                | 用于避免闪烁         |
| `#default`         | 被包裹内容                    | 有内容时出现遮罩     |
| `#tip`             | 自定义提示内容                | 需要富内容时使用     |

## 使用规范

1. 按需引入 `import { Spin } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `spinning` 由请求状态驱动，并在 `finally` 复位，异常分支最容易漏。
3. 设 `:delay="300"`，快速请求不闪烁，慢请求才显示。
4. 包裹模式要求内容有确定高度，否则遮罩高度塌陷。

## 反例

```vue
<!-- 错误：spinning 写死 true，请求结束后永远转圈 -->
<a-spin :spinning="true">
  <a-list :data-source="rows" />
</a-spin>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Spin } from 'ant-design-vue'

const loading = ref(false)
const rows = ref<any[]>([])

// finally 保证异常时也能关闭加载态
const load = async () => {
  loading.value = true
  try {
    const res = await fetch('/api/rows')
    rows.value = await res.json()
  } finally {
    loading.value = false
  }
}
load()
</script>

<template>
  <a-spin :spinning="loading" :delay="300" tip="加载中…" style="min-height: 200px">
    <a-list :data-source="rows">
      <template #renderItem="{ item }"
        ><a-list-item>{{ item.name }}</a-list-item></template
      >
    </a-list>
  </a-spin>
</template>
```
