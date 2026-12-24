---
skill: element-plus
title: SelectV2
category: 表单（Form）
names: [SelectV2]
summary: 虚拟滚动下拉，选项上千时使用，选项只能通过 :options 与 props 映射传入
---

# `SelectV2`

> Element Plus（element-plus）· 分类：表单（Form） · [返回目录](../index.md)

## 用途

`Select` 的虚拟滚动版本：下拉列表只渲染可视区域内的选项，几千甚至上万条数据也能流畅滚动。它不使用 `el-option` 子组件，所有选项通过 `:options` 一次性传入，并用 `:props` 做字段映射。

## 何时使用 / 何时不用

- 用：选项数量超过 1000（城市、商品、账号列表）且需要一次性展示。
- 用：需要固定行高的虚拟滚动列表，对滚动性能敏感。
- 用：选项数据已经是数组对象，只需做字段映射。
- 不用：选项少于 200 条，用 `Select`，API 更简单、生态更完整。
- 不用：需要自定义每个选项的复杂结构（多行、图片），`SelectV2` 的插槽能力弱于 `Select`。

## 关键 API

| 属性 / 事件 / 插槽                        | 说明与取值                            | 默认值或注意事项                                 |
| ----------------------------------------- | ------------------------------------- | ------------------------------------------------ |
| `v-model`                                 | 选中值                                | 多选时为数组                                     |
| `options`                                 | 选项数组                              | 必填；不接收 `el-option` 子组件                  |
| `props`                                   | 字段映射 `{ label, value, disabled }` | 默认字段名即为 `label` / `value`，不一致必须映射 |
| `height`                                  | 下拉列表高度（px）                    | 默认 `274`，影响可视条数                         |
| `item-height`                             | 单行高度（px）                        | 默认 `34`，自定义样式后必须同步                  |
| `multiple`                                | 多选                                  | 默认 `false`                                     |
| `collapse-tags` / `collapse-tags-tooltip` | 多选值折叠为 +N                       | 多选建议同时开启两个                             |
| `filterable`                              | 本地过滤                              | 默认 `false`；上万条时优先远程过滤               |

## 使用规范

1. 选项只能通过 `:options` 传，写 `el-option` 子节点不会渲染，这是从 `Select` 迁移时最常见的错误。
2. `:props` 的 `value` 字段必须唯一且稳定，用索引当值会在数据更新后错选。
3. 自定义了选项行高时必须同步 `item-height`，否则虚拟滚动会错位、点击命中错行。
4. 数据量极大时优先「远程搜索 + 限制返回条数」，虚拟滚动只是缓解渲染压力，不解决传输成本。
5. `filterable` 是本地过滤，基于已加载的全部选项；未加载的数据无法被搜到，需用远程模式。
6. 多选回填的值数组元素类型必须与 `props.value` 一致，否则标签显示为原始值。

## 反例

```vue
<!-- 错误：用 el-option 写选项，SelectV2 完全不渲染；props 字段名也没映射 -->
<el-select-v2 v-model="city" :options="cities">
  <el-option label="北京" value="beijing" />
</el-select-v2>
```

## 示例

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue'

// 假设接口返回的是 { code, name } 结构
const cities = ref<{ code: string; name: string }[]>([])
const city = ref<string>('')

function load() {
  cities.value = Array.from({ length: 3000 }, (_, i) => ({
    code: `city-${i}`,
    name: `城市 ${i}`,
  }))
}

onMounted(load)
</script>

<template>
  <!-- 必须用 props 做字段映射，并通过 options 传数据 -->
  <el-select-v2
    v-model="city"
    :options="cities"
    :props="{ label: 'name', value: 'code' }"
    :height="300"
    :item-height="34"
    filterable
    clearable
    placeholder="请选择城市"
  />
</template>
```
