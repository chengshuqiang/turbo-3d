---
skill: ant-design-vue
title: Select
category: 数据录入 Data Entry
names: [Select]
summary: 下拉选择用 v-model:value 绑值，mode="multiple" 时值为数组，远程搜索需关闭本地过滤并做防抖。
---

# `Select`

> 返回目录：[index.md](../index.md)

## 用途

从一组选项中选一个或多个，节省空间并约束取值，解决选项较多时单选控件的占位问题。视觉上是带下拉箭头的选择框，展开后为浮层列表。

## 何时使用 / 何时不用

- 用：选项超过 5 个，或需要远程加载。
- 用：多选标签场景，`mode="multiple"` 或 `"tags"`。
- 用：需要搜索过滤的下拉选择。
- 不用：2~3 个互斥选项，改用 `Radio`，一次点选更快。
- 不用：值可为任意自由文本，改用 `AutoComplete`。

## 关键 API

| 属性 / 事件 / 插槽    | 说明与取值                     | 默认值或注意事项          |
| --------------------- | ------------------------------ | ------------------------- |
| `value`               | 选中值，配 `v-model:value`     | 多选时为数组              |
| `options`             | 选项数组，含 `value` / `label` | 也可用子元素写法          |
| `mode`                | `multiple` / `tags`            | 变更后值类型随之变化      |
| `showSearch`          | 布尔，可搜索                   | 模板写 `show-search`      |
| `filterOption`        | 本地过滤函数或 `false`         | 远程搜索必须设 `false`    |
| `@change` / `@search` | 值变化 / 搜索变化              | 远程搜索在 `@search` 请求 |

## 使用规范

1. 按需引入 `import { Select } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 单选初值为 `undefined`，多选必须是 `[]`，类型不符会导致回填失败。
3. 远程搜索关闭本地过滤并做防抖，同时丢弃过期响应避免结果闪回。
4. 选项过千时交给后端搜索，不要一次渲染全部选项。
5. `mode="tags"` 允许创建不存在的选项，仅在业务接受自由输入时使用。
6. 弹层在弹窗或表格内被裁剪时配置 `getPopupContainer`。

## 反例

```vue
<!-- 错误：多选初始值给 null，且远程搜索仍开启本地过滤 -->
<a-select v-model:value="ids" mode="multiple" show-search :options="list" @search="load" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Select } from 'ant-design-vue'

const ids = ref<string[]>([])
const options = ref<{ value: string; label: string }[]>([])
let timer: ReturnType<typeof setTimeout> | null = null

const onSearch = (kw: string) => {
  if (timer) clearTimeout(timer)
  timer = setTimeout(async () => {
    const res = await fetch(`/api/users?kw=${encodeURIComponent(kw)}`)
    options.value = await res.json()
  }, 300)
}
</script>

<template>
  <a-select
    v-model:value="ids"
    mode="multiple"
    :options="options"
    :filter-option="false"
    allow-clear
    placeholder="选择成员"
    style="width: 320px"
    @search="onSearch"
  />
</template>
```
