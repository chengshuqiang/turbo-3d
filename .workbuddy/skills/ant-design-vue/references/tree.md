---
skill: ant-design-vue
title: Tree
category: 数据展示 Data Display
names: [Tree]
summary: 树形结构用 treeData 配 field-names 映射字段，勾选受控于 checkedKeys 与 check 事件，否则联动失效。
---

# `Tree`

> 返回目录：[index.md](../index.md)

## 用途

展示层级数据并支持展开、选中与勾选，解决多级结构浏览与批量选择的问题。视觉上是缩进的节点列表，带展开箭头与勾选框。

## 何时使用 / 何时不用

- 用：组织架构、权限菜单树的展示与配置。
- 用：需要父子联动勾选的批量选择。
- 用：需要异步加载子节点的大树。
- 不用：层级浅且要多字段对比，改用 `Table` 的展开行。
- 不用：只需选一个节点，改用 `TreeSelect`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                          | 默认值或注意事项                |
| ------------------ | ----------------------------------- | ------------------------------- |
| `treeData`         | 字段为 `title` / `key` / `children` | 也可用 `TreeNode` 写法          |
| `fieldNames`       | 字段映射                            | 后端用 `id` / `name` 时必须配置 |
| `checkedKeys`      | 勾选节点，配 `v-model:checkedKeys`  | 与选中是两套状态                |
| `selectedKeys`     | 选中节点，配 `v-model:selectedKeys` | 不影响勾选                      |
| `checkable`        | 布尔，显示勾选框                    | 默认父子联动                    |
| `loadData`         | 异步加载子节点                      | 返回 Promise 并回填 children    |

## 使用规范

1. 按需引入 `import { Tree } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `checkedKeys` 与 `selectedKeys` 是两套独立状态，不要共用同一个数组。
3. 父子联动时 `@check` 返回的 keys 可能不含半选父节点，保存前确认后端需要的集合。
4. 开启 `check-strictly` 后勾选父节点不带子节点，回显逻辑需同步调整。
5. 异步 `loadData` 要把子节点赋给对应节点的 `children`，并保持节点引用稳定。
6. `treeData` 更新会重建整棵树，展开状态需用 `expandedKeys` 受控保存。

## 反例

```vue
<!-- 错误：checkedKeys 只初始化一次，勾选后不回写，联动状态丢失 -->
<a-tree :tree-data="tree" checkable :checked-keys="checked" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Tree } from 'ant-design-vue'

const checkedKeys = ref<string[]>([])
const expandedKeys = ref<string[]>(['0'])
const treeData = [{ id: '0', name: '全部', children: [{ id: '1', name: '研发部' }] }]
// check 回调返回当前勾选集合，需回写
const onCheck = (keys: any) => {
  checkedKeys.value = keys as string[]
}
</script>

<template>
  <a-tree
    v-model:checkedKeys="checkedKeys"
    v-model:expandedKeys="expandedKeys"
    :tree-data="treeData"
    :field-names="{ key: 'id', title: 'name', children: 'children' }"
    checkable
    @check="onCheck"
  />
</template>
```
