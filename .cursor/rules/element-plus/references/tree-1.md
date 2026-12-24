---
skill: element-plus
title: Tree
category: 组件实例方法
names: [Tree]
summary: 树实例方法：filter 需配 filter-node-method，setCheckedKeys 依赖 node-key 否则静默失效
---

# `Tree`

> Element Plus（element-plus）· 分类：组件实例方法 · [返回目录](../index.md)

## 用途

在不重建数据的前提下操作树的运行态：按关键词过滤节点、程序化勾选 / 读取节点、展开到指定节点、更新节点数据。权限回填、搜索定位、批量勾选都依赖这些方法。

## 何时使用 / 何时不用

- 用：搜索框输入时 `filter(keyword)` 过滤树，保留展开状态。
- 用：编辑权限时用 `setCheckedKeys(keys)` 回填已勾选节点。
- 用：提交时用 `getCheckedKeys()` + `getHalfCheckedKeys()` 读取勾选结果。
- 用：定位到某个节点用 `setCurrentKey(key)` 并展开父级。
- 不用：只是渲染静态树，用 `:data` 与 `default-expanded-keys` 即可。
- 不用：需要拖拽排序后持久化，用 `@node-drop` 事件而非实例方法。

## 关键 API

| 属性 / 事件 / 插槽             | 说明与取值           | 默认值或注意事项                        |
| ------------------------------ | -------------------- | --------------------------------------- |
| `filter(value)`                | 过滤节点             | 必须配 `filter-node-method`，否则不生效 |
| `setCheckedKeys(keys)`         | 设置勾选节点         | 依赖 `node-key`，缺失时静默失效         |
| `getCheckedKeys()`             | 获取全选中的节点 key | 不含半选父节点                          |
| `getHalfCheckedKeys()`         | 获取半选父节点 key   | 权限提交通常要与全选一起提交            |
| `setCurrentKey(key)`           | 设置当前高亮节点     | 需要 `highlight-current` 才可见         |
| `getNode(key)`                 | 获取节点对象         | 可用于读取 `data` / 展开状态            |
| `updateKeyChildren(key, data)` | 更新子节点           | 懒加载后回填子节点时使用                |

## 使用规范

1. 必须设置 `node-key`，否则 `setCheckedKeys` 静默失败，表现为「权限回填不上」。
2. `filter()` 必须配 `filter-node-method`，且过滤函数要处理空关键词（返回 `true` 表示全部显示）。
3. 回填勾选前确认 `check-strictly`：不开启时父节点会被子节点反推，提交结果与后端不一致。
4. 提交权限要合并 `getCheckedKeys()` 与 `getHalfCheckedKeys()`，漏掉半选父节点会导致菜单不显示。
5. 调用前确保树已渲染（`await nextTick()`），异步数据要等 `data` 到位后再回填。
6. 模板引用标 `ref<InstanceType<typeof ElTree>>()`，避免方法名拼错无提示。

## 反例

```vue
<!-- 错误：没有 node-key，回填 setCheckedKeys 静默失效；filter 也没有配套方法 -->
<script setup lang="ts">
function fill(keys: string[]) {
  treeRef.value?.setCheckedKeys(keys) // 不生效
}
function search(v: string) {
  treeRef.value?.filter(v) // 缺少 filter-node-method
}
</script>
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

function filterNode(value: string, data: { label: string }) {
  if (!value) return true // 空关键词显示全部
  return data.label.includes(value)
}

function onSearch(value: string) {
  treeRef.value?.filter(value)
}

// 回填后提交时需带上半选父节点
async function fillAndSubmit(keys: string[]) {
  await nextTick()
  treeRef.value?.setCheckedKeys(keys)
  const checked = treeRef.value?.getCheckedKeys() ?? []
  const half = treeRef.value?.getHalfCheckedKeys() ?? []
  await api.savePermissions([...checked, ...half])
}
</script>

<template>
  <el-input v-model="keyword" clearable placeholder="搜索菜单" @input="onSearch" />
  <el-tree
    ref="treeRef"
    :data="menus"
    node-key="id"
    show-checkbox
    highlight-current
    :props="{ label: 'label', children: 'children' }"
    :filter-node-method="filterNode"
  />
</template>
```
