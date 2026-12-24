---
skill: element-plus
title: Select
category: 表单（Form）
names: [Select]
summary: 下拉选择器，v-model 绑值，多选为数组，远程搜索需回填 loading 并防抖
---

# `Select`

> Element Plus（element-plus）· 分类：表单（Form） · [返回目录](../index.md)

## 用途

从一组预定义选项中选择一个或多个值，是表单里最常用的选择控件。支持本地过滤、远程搜索、多选标签、可创建新选项，选项通过 `el-option` 子组件声明。

## 何时使用 / 何时不用

- 用：选项超过 5 个、不适合平铺展示的枚举字段。
- 用：需要搜索过滤的长列表（远程搜索 + 防抖）。
- 用：多选并需要把已选值以标签形式展示（`multiple` + `collapse-tags`）。
- 不用：只有 2~3 个互斥选项，用 `Radio` 更直观；是 / 否开关用 `Switch`。
- 不用：选项上千且需一次性展示，改用 `SelectV2`（虚拟滚动）。

## 关键 API

| 属性 / 事件 / 插槽         | 说明与取值     | 默认值或注意事项                                      |
| -------------------------- | -------------- | ----------------------------------------------------- |
| `v-model`                  | 选中值         | `multiple` 时必须为数组                               |
| `multiple`                 | 多选           | 默认 `false`；值类型随之改变                          |
| `clearable`                | 清空按钮       | 默认 `false`，清空后单选取 `''` 或 `undefined`        |
| `filterable`               | 可输入过滤     | 默认 `false`                                          |
| `remote` + `remote-method` | 远程搜索       | 必须同时配 `filterable` 与 `loading`                  |
| `loading`                  | 加载中状态     | 远程搜索期间必须置 `true`，结束后复位                 |
| `allow-create`             | 允许创建新选项 | 默认 `false`，需配 `filterable`，且值可能是任意字符串 |
| `collapse-tags`            | 多选值折叠     | 默认 `false`，配 `collapse-tags-tooltip` 查看全部     |

## 使用规范

1. `multiple` 时 `v-model` 必须是数组，把它当字符串处理会直接报错或取不到值。
2. 远程搜索必须防抖（≥ 300ms）并在请求前后切换 `:loading`，同时丢弃过期响应，避免旧结果覆盖新结果。
3. `el-option` 的 `value` 必须唯一且类型一致；用 `label` 当值时改名会导致历史数据失效。
4. `allow-create` 会产生枚举外的值，只在确定后端能接受自由文本时开启，否则改用 `filterable`。
5. 选项异步加载时要区分「加载中」与「无数据」，通过 `#empty` 或 `#loading` 给出明确文案。
6. 多选标签很多时开启 `collapse-tags` + `collapse-tags-tooltip`，否则输入框会被撑高。

## 反例

```vue
<!-- 错误：远程搜索没有 loading 也没有防抖，输入时列表闪空、旧结果覆盖新结果 -->
<el-select v-model="userId" filterable remote :remote-method="(q) => search(q)">
  <el-option v-for="u in users" :key="u.id" :label="u.name" :value="u.id" />
</el-select>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

const userIds = ref<string[]>([])
const users = ref<{ id: string; name: string }[]>([])
const loading = ref(false)
let seq = 0

async function search(query: string) {
  const current = ++seq
  loading.value = true
  try {
    const res = await api.searchUsers(query) // 远程检索
    if (current !== seq) return // 丢弃过期响应
    users.value = res
  } finally {
    if (current === seq) loading.value = false
  }
}
</script>

<template>
  <!-- 多选：值为数组；远程搜索回填 loading；已选标签折叠 -->
  <el-select
    v-model="userIds"
    multiple
    filterable
    remote
    :remote-method="search"
    :loading="loading"
    collapse-tags
    collapse-tags-tooltip
    clearable
    placeholder="搜索并选择负责人"
  >
    <el-option v-for="u in users" :key="u.id" :label="u.name" :value="u.id" />
    <template #empty>
      <span>没有匹配的负责人</span>
    </template>
  </el-select>
</template>
```
