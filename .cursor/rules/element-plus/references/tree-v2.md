---
skill: element-plus
title: TreeV2
category: 数据展示
names: [TreeV2]
summary: 虚拟滚动树，支持上万节点，data 需扁平且必须给固定高度，API 与 Tree 不同
---

# `TreeV2`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

面向海量节点的树：只渲染可视区域内的行，展开上万节点的组织架构也不卡顿。数据以扁平结构传入（通过字段指定父子关系），容器高度由外部固定，实例方法与 `Tree` 不完全一致。

## 何时使用 / 何时不用

- 用：组织架构、权限菜单、分类树等节点数上千的场景。
- 用：需要在固定高度区域内滚动浏览整棵树。
- 用：需要按需过滤（`filter`）并仍保持虚拟滚动性能。
- 不用：节点只有几十上百个，用 `Tree`，API 更完整（拖拽、懒加载等）。
- 不用：需要拖拽排序，`TreeV2` 不支持，用 `Tree` 的 `draggable`。

## 关键 API

| 属性 / 事件 / 插槽       | 说明与取值                             | 默认值或注意事项                                |
| ------------------------ | -------------------------------------- | ----------------------------------------------- |
| `data`                   | 扁平节点数组                           | 每项含唯一值、标签、父级标识，通过 `props` 映射 |
| `props`                  | `{ value, label, children, disabled }` | `value` 必须唯一且稳定                          |
| `height`                 | 可视区域高度（px）                     | 必填，虚拟滚动依赖它计算行数                    |
| `item-size`              | 单行高度                               | 默认 `26`，自定义行高必须同步                   |
| `show-checkbox`          | 显示复选框                             | 默认 `false`                                    |
| `check-strictly`         | 父子不联动                             | 默认 `false`，需要独立勾选父节点时开启          |
| `default-expanded-keys`  | 默认展开节点值                         | 只影响初始状态，后续由内部维护                  |
| `@node-click` / `@check` | 节点点击 / 勾选                        | 勾选回调参数与 `Tree` 有差异                    |

## 使用规范

1. `data` 必须是扁平数组（父子通过字段关联），直接传 `children` 嵌套结构不会渲染。
2. `height` 必填且为数字像素，未设置时容器塌陷、虚拟滚动失效。
3. `item-size` 必须与实际行高一致，否则滚动定位偏移、点击命中错行。
4. `props.value` 必须全局唯一，用索引或重复编码会导致勾选串行。
5. 不要照搬 `Tree` 的实例方法名与参数，两套 API 存在差异，以安装版本的文档为准。
6. 默认展开节点不要太多，一次展开上万个节点仍会产生大量计算，按需展开更稳。

## 反例

```vue
<!-- 错误：照搬 Tree 的嵌套 children 数据结构，且没有给 height，树渲染为空/塌陷 -->
<el-tree-v2 :data="treeData" :props="{ label: 'name', children: 'children' }" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

type FlatNode = { id: string; name: string; parentId: string | null }

// 扁平数据：父子通过 parentId 关联
const nodes = ref<FlatNode[]>(
  Array.from({ length: 5000 }, (_, i) => ({
    id: `node-${i}`,
    name: `节点 ${i}`,
    parentId: i === 0 ? null : `node-${Math.floor(i / 10)}`,
  })),
)
const checkedKeys = ref<string[]>([])

function onCheck() {
  // 真实项目：提交勾选的节点
}
</script>

<template>
  <!-- 必填 height，item-size 与实际行高一致 -->
  <el-tree-v2
    :data="nodes"
    :props="{ value: 'id', label: 'name', children: 'children' }"
    :height="480"
    :item-size="28"
    show-checkbox
    check-strictly
    :default-expanded-keys="['node-0']"
    @check="onCheck"
  />
</template>
```
