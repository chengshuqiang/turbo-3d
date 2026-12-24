---
skill: ant-design-vue
title: Cascader
category: 数据录入 Data Entry
names: [Cascader]
summary: 多级联动选择，v-model:value 绑数组路径，字段不匹配时用 field-names 映射，避免手工转换整棵树。
---

# `Cascader`

> 返回目录：[index.md](../index.md)

## 用途

在具有父子层级的数据（省市区、类目、组织）中选择一条路径，解决逐级筛选的录入问题。视觉上是下拉面板内并列展开的多列列表。

## 何时使用 / 何时不用

- 用：省市区、行业类目等严格层级数据。
- 用：只选到某一级，配合 `changeOnSelect`。
- 不用：层级扁平（一级分类），改用 `Select`。
- 不用：层级深且需靠关键字命中叶子，改用 `TreeSelect`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                                    | 默认值或注意事项                |
| ------------------ | --------------------------------------------- | ------------------------------- |
| `value`            | 选中路径数组，配 `v-model:value`              | 不是单个值                      |
| `options`          | 树数据，字段为 `value` / `label` / `children` | 节点需唯一 `value`              |
| `fieldNames`       | 字段映射                                      | 后端用 `id` / `name` 时必须配置 |
| `changeOnSelect`   | 布尔，允许选中间层级                          | 默认只能选叶子                  |
| `showSearch`       | 布尔，支持关键字搜索                          | 大数据量建议开启                |
| `@change`          | 选中变化，参数为路径数组                      | 需要节点对象用第二个参数        |

## 使用规范

1. 按需引入 `import { Cascader } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 值类型固定为数组，表单初始值给 `[]` 而不是 `null`，否则回填失效。
3. 后端字段不一致时统一用 `:field-names`，禁止手工重写整棵树。
4. 异步加载子级要合并回原 `options`，并保持节点引用稳定，避免面板收起。
5. 开启搜索时明确只匹配叶子还是全路径，产品需有约定。

## 反例

```vue
<!-- 错误：值是字符串，且字段名未映射，树渲染为空白 -->
<a-cascader v-model:value="region" :options="list" />
<!-- list 形如 [{ id: 1, name: '浙江', children: [] }] -->
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Cascader } from 'ant-design-vue'

// 值必须是路径数组，初始给空数组
const region = ref<string[]>([])
const options = ref<any[]>([])

const load = async () => {
  const res = await fetch('/api/region')
  options.value = await res.json()
}
load()
</script>

<template>
  <a-cascader
    v-model:value="region"
    :options="options"
    :field-names="{ value: 'id', label: 'name', children: 'children' }"
    placeholder="请选择地区"
    show-search
  />
</template>
```
