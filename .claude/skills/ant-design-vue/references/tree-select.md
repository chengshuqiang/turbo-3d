---
skill: ant-design-vue
title: TreeSelect
category: 数据录入 Data Entry
names: [TreeSelect]
summary: 树形下拉用 v-model:value 配 treeData，标签字段是 title，开启 tree-checkable 后值为数组。
---

# `TreeSelect`

> 返回目录：[index.md](../index.md)

## 用途

在带层级结构的下拉中逐级选择（组织架构、类目、区域），解决层级数据在有限空间内的选择问题。视觉上是普通下拉框，展开后为树形列表。

## 何时使用 / 何时不用

- 用：选择部门、岗位、类目等树形数据。
- 用：需要多选父子节点，开启 `tree-checkable`。
- 不用：只有一两层且选项少，改用 `Cascader` 或 `Select`。
- 不用：需要边看树边看详情，改用左侧 `Tree` 加右侧内容区。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                            | 默认值或注意事项                |
| ------------------ | ------------------------------------- | ------------------------------- |
| `value`            | 选中值，配 `v-model:value`            | 勾选模式下为数组                |
| `treeData`         | 字段为 `value` / `title` / `children` | 用 `label` 会渲染空白           |
| `treeCheckable`    | 布尔，显示勾选框                      | 模板写 `tree-checkable`         |
| `fieldNames`       | 字段映射                              | 后端用 `id` / `name` 时必须配置 |
| `showSearch`       | 布尔，可搜索                          | 大树场景必备                    |
| `@change`          | 选中变化                              | 多选时参数为数组                |

## 使用规范

1. 按需引入 `import { TreeSelect } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 标签字段是 `title` 而不是 `label`，这是与 `Select` 最容易混淆的一点。
3. 后端字段不一致时统一配 `:field-names`，不要在请求后重写整棵树。
4. 勾选模式初值必须是数组，单选值为 `undefined`，混用会导致回填失败。
5. 勾选父节点是否返回父值由 `treeCheckStrictly` 决定，需与后端约定。
6. 弹层在弹窗内被裁剪时配置 `getPopupContainer`。

## 反例

```vue
<!-- 错误：用 label 作标签字段，且勾选模式初值给字符串 -->
<a-tree-select
  v-model:value="dept"
  :tree-data="[{ value: 'd1', label: '研发部' }]"
  tree-checkable
/>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { TreeSelect } from 'ant-design-vue'

const selected = ref<string[]>([])
const treeData = ref<any[]>([])

const load = async () => {
  const res = await fetch('/api/dept/tree')
  treeData.value = await res.json()
}
load()
</script>

<template>
  <a-tree-select
    v-model:value="selected"
    :tree-data="treeData"
    :field-names="{ value: 'id', label: 'name', children: 'children' }"
    tree-checkable
    show-search
    tree-node-filter-prop="name"
    placeholder="请选择部门"
    style="width: 280px"
  />
</template>
```
