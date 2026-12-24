---
skill: element-plus
title: TreeSelect
category: 数据展示
names: [TreeSelect]
summary: 下拉树选择器，数据规则同 Tree，多选后值为数组，check-strictly 决定父子联动
---

# `TreeSelect`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

把树形结构塞进一个下拉框里选择节点，兼顾「层级清晰」与「节省空间」。适合部门 / 区域 / 分类这类有层级但只需选一个（或多个）节点的表单字段。

## 何时使用 / 何时不用

- 用：选择部门、上级分类、归属区域等树形字段。
- 用：层级较深但页面空间有限，不适合直接铺开 `Tree`。
- 用：需要复选多个节点（`multiple` + `show-checkbox`）。
- 不用：需要同时看到整棵树并频繁操作，用 `Tree` 直接铺开。
- 不用：层级只有一层，用 `Select`；层级选择需要逐级确认，用 `Cascader`。

## 关键 API

| 属性 / 事件 / 插槽           | 说明与取值                             | 默认值或注意事项                                     |
| ---------------------------- | -------------------------------------- | ---------------------------------------------------- |
| `v-model`                    | 选中节点值                             | 多选时为数组，单选为单值                             |
| `data`                       | 树数据                                 | 字段名可通过 `props` 映射                            |
| `props`                      | 树配置 `{ label, children, disabled }` | 字段名不一致必须映射                                 |
| `multiple` + `show-checkbox` | 多选                                   | `multiple` 单独开启时值仍是数组                      |
| `check-strictly`             | 父子不联动                             | 默认 `false`；需要选父节点时必须开启                 |
| `render-after-expand`        | 展开后才渲染子节点                     | 默认 `true`，大数据量建议保持                        |
| `filterable`                 | 可搜索                                 | 默认 `false`，需配 `filter-node-method` 处理复杂匹配 |
| `@change`                    | 值变化                                 | 多选返回数组，单选返回单值                           |

## 使用规范

1. 多选（`multiple`）时 `v-model` 必须是数组，按字符串处理会直接报错。
2. 需要选中父节点本身（不只是选其子节点）时必须开 `check-strictly`，否则父节点只是展开项。
3. 树数据必须有稳定的 `value` / `label` 字段，用索引当值在数据更新后会错选。
4. 异步加载完整树后再回填 `v-model`，否则值找不到对应节点，输入框会显示原始 ID。
5. `filterable` 的默认匹配只针对 `label`，需要按编码搜索时自行实现 `filter-node-method`。
6. 表单校验 `trigger` 用 `change`，并注意多选时空数组也会触发校验，需明确文案。

## 反例

```vue
<!-- 错误：多选模式下把值当字符串处理，且没有 props 映射 -->
<script setup lang="ts">
const dept = ref('') // 多选应为数组
</script>
<el-tree-select v-model="dept" :data="tree" multiple show-checkbox />
```

## 示例

```vue
<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import type { FormRules } from 'element-plus'

type Node = { id: string; name: string; children?: Node[] }
const form = reactive<{ deptIds: string[] }>({ deptIds: [] })
const tree = ref<Node[]>([])
const loading = ref(false)

onMounted(async () => {
  loading.value = true
  try {
    tree.value = await api.getDeptTree() // 先加载完整树
  } finally {
    loading.value = false
  }
})

const rules: FormRules = {
  deptIds: [
    { required: true, type: 'array', min: 1, message: '请选择归属部门', trigger: 'change' },
  ],
}
</script>

<template>
  <el-form :model="form" :rules="rules" label-width="88px">
    <el-form-item label="归属部门" prop="deptIds">
      <!-- 字段映射 + 多选 + 选父节点不联动子节点 -->
      <el-tree-select
        v-model="form.deptIds"
        :data="tree"
        :props="{ label: 'name', value: 'id', children: 'children' }"
        :loading="loading"
        multiple
        show-checkbox
        check-strictly
        filterable
        clearable
        placeholder="请选择部门"
      />
    </el-form-item>
  </el-form>
</template>
```
