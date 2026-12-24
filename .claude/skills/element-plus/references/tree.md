---
skill: element-plus
title: Tree
category: 数据展示
names: [Tree]
summary: 树形结构展示与勾选，node-key 必填，取值用 getCheckedKeys 与 getCheckedNodes
---

# `Tree`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

把有层级关系的数据渲染成可展开的树：目录、组织架构、权限菜单、分类体系。支持勾选、懒加载、拖拽排序、节点过滤与自定义节点内容，是层级选择与展示的通用方案。

## 何时使用 / 何时不用

- 用：需要展开 / 收起查看层级结构（菜单权限、部门架构）。
- 用：需要勾选多个节点并提交（`show-checkbox` + `getCheckedKeys`）。
- 用：需要在树里搜索节点（`filter` + `filter-node-method`）。
- 不用：只需要从层级里选一个值、空间又紧张，用 `TreeSelect`。
- 不用：节点上万且要流畅滚动，用 `TreeV2`（虚拟滚动）。

## 关键 API

| 属性 / 事件 / 插槽              | 说明与取值                              | 默认值或注意事项                                 |
| ------------------------------- | --------------------------------------- | ------------------------------------------------ |
| `data`                          | 树数据                                  | 字段名可通过 `props` 映射                        |
| `node-key`                      | 节点唯一标识字段                        | 必填，缺失时 `setCheckedKeys` 等回填方法静默失效 |
| `props`                         | `{ label, children, disabled, isLeaf }` | 懒加载时 `isLeaf` 必配                           |
| `show-checkbox`                 | 显示复选框                              | 默认 `false`                                     |
| `check-strictly`                | 父子勾选不联动                          | 默认 `false`；回填父节点时通常要开启             |
| `default-expanded-keys`         | 初始展开的节点                          | 仅初始生效，后续由用户操作控制                   |
| `@node-click` / `@check-change` | 节点点击 / 勾选变化                     | 勾选结果建议用实例方法统一读取                   |
| `#default`                      | 自定义节点 `{ node, data }`             | 内容需单行，复杂结构会破坏缩进对齐               |

## 使用规范

1. `node-key` 必须显式指定，`setCheckedKeys`、`getCheckedKeys`、`setCurrentKey` 都依赖它，缺失时静默失效。
2. 回填已勾选数据时要同时考虑 `check-strictly`：不开启时父节点会被子节点影响，回填结果与后端不一致。
3. 勾选结果统一用 `getCheckedKeys()` + `getHalfCheckedKeys()` 读取（半选父节点通常也要提交）。
4. 搜索用实例的 `filter(keyword)` 并配 `filter-node-method`，不要自己重建 `data`，会丢失展开状态。
5. 懒加载（`lazy` + `load`）时必须正确设置 `isLeaf`，否则叶子节点也会显示展开箭头。
6. `#default` 插槽里禁止做重计算或请求，展开大树的每个节点都会执行。

## 反例

```vue
<!-- 错误：没有 node-key，ref.setCheckedKeys 静默失败，权限回填不上 -->
<el-tree ref="treeRef" :data="menus" show-checkbox />
```

## 示例

```vue
<script setup lang="ts">
import { nextTick, ref } from 'vue'
import type { ElTree } from 'element-plus'

const treeRef = ref<InstanceType<typeof ElTree>>()
const keyword = ref('')
const menus = [
  { id: 'order', label: '订单', children: [{ id: 'order-list', label: '订单列表' }] },
  { id: 'user', label: '用户', children: [{ id: 'user-list', label: '用户列表' }] },
]

// 搜索必须走实例 filter + filter-node-method
function onSearch(value: string) {
  treeRef.value?.filter(value)
}

function filterNode(value: string, data: { label: string }) {
  if (!value) return true
  return data.label.includes(value)
}

// 回填：勾选父节点时需 check-strictly，否则会被子节点反推
async function fill(keys: string[]) {
  await nextTick()
  treeRef.value?.setCheckedKeys(keys)
}

function submit() {
  const checked = treeRef.value?.getCheckedKeys() ?? []
  const half = treeRef.value?.getHalfCheckedKeys() ?? []
  return [...checked, ...half] // 半选父节点通常也要提交
}
</script>

<template>
  <el-input v-model="keyword" placeholder="搜索菜单" clearable @input="onSearch" />
  <el-tree
    ref="treeRef"
    :data="menus"
    node-key="id"
    show-checkbox
    check-strictly
    :props="{ label: 'label', children: 'children' }"
    :filter-node-method="filterNode"
    :default-expanded-keys="['order']"
  />
</template>
```
