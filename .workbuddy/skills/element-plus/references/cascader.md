---
skill: element-plus
title: Cascader
category: 表单（Form）
names: [Cascader]
summary: 级联下拉选择，v-model 为路径数组，emitPath 与 checkStrictly 决定值形态
---

# `Cascader`

> Element Plus（element-plus）· 分类：表单（Form） · [返回目录](../index.md)

## 用途

用于在树形层级数据中逐列选择，例如「省 / 市 / 区」「一级分类 / 二级分类」。选中后输入框显示完整路径，值默认是各级 `value` 组成的数组。

## 何时使用 / 何时不用

- 用：选项天然有 2~4 层父子关系，且必须按层级逐级选择。
- 用：需要「只能选叶子」或「任意层级可选」两种策略时，通过 `props.checkStrictly` 切换。
- 用：远程懒加载层级数据（`props.lazy` + `lazyLoad`）。
- 不用：扁平选项列表，用 `Select`；需要在下拉里展示树形并能选多个节点，用 `TreeSelect`。
- 不用：只是想展示层级结构而不选值，用 `Tree`。

## 关键 API

| 属性 / 事件 / 插槽    | 说明与取值                     | 默认值或注意事项                                  |
| --------------------- | ------------------------------ | ------------------------------------------------- |
| `v-model`             | 选中路径数组，如 `['zj','hz']` | 多选时为二维数组                                  |
| `options`             | 级联数据                       | 每项含 `value` / `label` / `children`，字段可映射 |
| `props.emitPath`      | 是否输出完整路径               | 默认 `true`；改 `false` 后只输出末级值            |
| `props.checkStrictly` | 任意层级可选                   | 默认 `false`，只能选叶子节点                      |
| `props.multiple`      | 多选                           | 默认 `false`                                      |
| `show-all-levels`     | 输入框是否显示完整路径         | 默认 `true`，窄容器可设 `false`                   |
| `filterable`          | 可搜索                         | 默认 `false`，开启后需配 `filter-method` 处理远程 |
| `@change`             | 值变化 `(value)`               | 拿原始节点信息用 `#default` 或 `getCheckedNodes`  |

## 使用规范

1. 明确 `props.emitPath` 的取值并与后端对齐，`true` 是完整路径数组、`false` 只有末级，改动会造成脏数据。
2. `value` 必须在整棵树内唯一，跨层级重复会导致回显选中错误节点。
3. 只允许选叶子时保持 `checkStrictly: false`；需要选任意层级必须显式开启，否则父节点点不动。
4. 数据量大时开启 `props.lazy` + `lazyLoad` 逐级加载，禁止一次性拉全量省市区。
5. 表单必填校验的 `trigger` 用 `change`，`blur` 在浮层选择时可能不触发。
6. 窄容器（侧栏、表格内）设 `:show-all-levels="false"`，避免完整路径把输入框撑破。

## 反例

```vue
<!-- 错误：value 在多层级里重复，且 emitPath 被改过，回显与后端都对不上 -->
<el-cascader v-model="region" :options="options" :props="{ emitPath: false }" />
<!-- options 中多个层级都使用 value: '1' -->
```

## 示例

```vue
<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'

const formRef = ref<FormInstance>()
const form = reactive<{ region: string[] }>({ region: [] })

const options = [
  {
    value: 'zj',
    label: '浙江',
    children: [{ value: 'hz', label: '杭州', children: [{ value: 'xh', label: '西湖区' }] }],
  },
  {
    value: 'js',
    label: '江苏',
    children: [{ value: 'nj', label: '南京', children: [{ value: 'gl', label: '鼓楼区' }] }],
  },
]

const rules: FormRules = {
  region: [{ required: true, type: 'array', message: '请选择所在地区', trigger: 'change' }],
}
</script>

<template>
  <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
    <el-form-item label="地区" prop="region">
      <!-- 只允许选到区级，输出完整路径 -->
      <el-cascader
        v-model="form.region"
        :options="options"
        :props="{ checkStrictly: false, emitPath: true }"
        filterable
        clearable
        placeholder="请选择省 / 市 / 区"
      />
    </el-form-item>
  </el-form>
</template>
```
