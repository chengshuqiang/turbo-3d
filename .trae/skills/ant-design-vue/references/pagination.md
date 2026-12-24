---
skill: ant-design-vue
title: Pagination
category: 导航 Navigation
names: [Pagination]
summary: 独立分页器用受控 current 与 pageSize 配后端 total，在 change 里回写并重新请求，避免假分页。
---

# `Pagination`

> 返回目录：[index.md](../index.md)

## 用途

在数据超过一屏时提供翻页与每页条数控制，解决长列表浏览与分段请求的问题。视觉上是页码按钮加条数选择器。

## 何时使用 / 何时不用

- 用：表格、列表的服务端分页。
- 用：卡片网格底部需要翻页。
- 不用：数据已全量加载且容器可滚动，改用虚拟滚动。
- 不用：表格场景直接用 `Table` 的 `pagination` 配置。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                      | 默认值或注意事项            |
| ------------------ | ------------------------------- | --------------------------- |
| `current`          | 当前页，配 `v-model:current`    | 受控，翻页需回写            |
| `pageSize`         | 每页条数，配 `v-model:pageSize` | 切换需重新请求              |
| `total`            | 总条数                          | 必须来自后端                |
| `showSizeChanger`  | 布尔，显示条数选择              | 模板写 `show-size-changer`  |
| `showTotal`        | 函数，展示总数文案              | 参数为 `total`              |
| `@change`          | 页码或条数变化                  | 参数为 `page` 与 `pageSize` |

## 使用规范

1. 按需引入 `import { Pagination } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `total` 必须是后端总数，用 `list.length` 会导致永远只有一页。
3. 切换每页条数时把 `current` 重置为 1，否则可能停留在空页。
4. 受控模式必须监听 `@change` 回写，否则点击后页码弹回。
5. 删除最后一页的最后一条后要回退页码，避免出现空列表。
6. 页码状态同步到 URL query，刷新与分享后能保持位置。

## 反例

```vue
<!-- 错误：total 用当前页长度，且不回写 current，翻页无反应 -->
<a-pagination :current="1" :total="rows.length" @change="load" />
```

## 示例

```vue
<script setup lang="ts">
import { reactive } from 'vue'
import { Pagination } from 'ant-design-vue'

const state = reactive({ page: 1, pageSize: 20, total: 0 })
const load = async () => {
  const res = await fetch(`/api/rows?page=${state.page}&size=${state.pageSize}`)
  state.total = (await res.json()).total
}
// 条数变化时回到第一页
const onChange = (page: number, pageSize: number) => {
  state.page = pageSize !== state.pageSize ? 1 : page
  state.pageSize = pageSize
  load()
}
load()
</script>

<template>
  <a-pagination
    :current="state.page"
    :page-size="state.pageSize"
    :total="state.total"
    show-size-changer
    :show-total="(t: number) => `共 ${t} 条`"
    @change="onChange"
  />
</template>
```
