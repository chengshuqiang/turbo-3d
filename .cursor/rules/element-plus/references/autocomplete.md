---
skill: element-plus
title: Autocomplete
category: 表单（Form）
names: [Autocomplete]
summary: 输入框远程联想补全，fetch-suggestions 必须防抖并处理请求竞态与加载态
---

# `Autocomplete`

> Element Plus（element-plus）· 分类：表单（Form） · [返回目录](../index.md)

## 用途

在一个文本输入框下方给出候选建议列表，用户可自由输入也可从建议里选一条。典型形态是搜索框输入关键词后弹出远程匹配结果，选中即回填。

## 何时使用 / 何时不用

- 用：搜索框输入即联想（商品名、用户名、城市），允许提交未匹配的原始输入。
- 用：候选来自远程接口、数量不确定的场景。
- 用：希望「输入 + 建议」一体，而不是先点开下拉再选。
- 不用：值必须从固定选项中选择，改用 `Select`（`Autocomplete` 不保证选中项合法）。
- 不用：候选是层级结构，用 `Cascader`；候选量上千且需虚拟滚动，用 `SelectV2`。

## 关键 API

| 属性 / 事件 / 插槽      | 说明与取值                  | 默认值或注意事项                                |
| ----------------------- | --------------------------- | ----------------------------------------------- |
| `v-model`               | 输入框文本                  | 选中建议后自动回填该项 `value`                  |
| `fetch-suggestions`     | `(queryString, cb) => void` | 必须调 `cb([{ value, ... }])`，不调则永远无建议 |
| `debounce`              | 输入防抖毫秒                | 默认 `300`，远程接口建议 ≥ 300                  |
| `value-key`             | 候选项中作为值的字段        | 默认 `value`，字段名不一致时必须显式传          |
| `trigger-on-focus`      | 聚焦即请求一次              | 默认 `true`，会额外消耗一次请求                 |
| `hide-loading`          | 隐藏加载图标                | 默认 `false`，不要关闭，用户需要等待反馈        |
| `select-when-unmatched` | 无匹配时回车也触发 `select` | 默认 `false`，需要「自由输入也可提交」时才开    |
| `@select`               | 选中建议 `(item)`           | 需要拿 id 等附加字段时在此取                    |

## 使用规范

1. `fetch-suggestions` 里必须调用回调 `callback(list)`，且每项至少包含 `value` 字段，否则列表为空。
2. 远程请求必须防抖并处理竞态（记录最后一次查询字符串，丢弃过期响应），否则快速输入会显示旧结果。
3. 选项含 `id` 时，`@select` 里保存 `id` 到表单模型，禁止只存文本，提交时后端需要主键。
4. 该组件不校验值是否存在于候选中，需要「必须选中合法值」时必须改用 `Select` 或额外校验。
5. 表单校验的 `trigger` 用 `change`，不要只用 `blur`，否则选中建议后校验不触发。
6. 联想结果建议限制条数（≤ 20），并在空结果时给出提示文案，避免浮层空白。

## 反例

```vue
<!-- 错误：没有调用 callback，也没有防抖，快速输入时旧结果覆盖新结果 -->
<script setup lang="ts">
async function fetchSuggestions(query: string, cb: (list: any[]) => void) {
  const res = await api.search(query) // 需要防抖与竞态处理
  suggestions.value = res // 只赋值，没调 cb，列表永远空
}
</script>
<el-autocomplete v-model="keyword" :fetch-suggestions="fetchSuggestions" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

const keyword = ref('')
const productId = ref('')
const loading = ref(false)
let seq = 0 // 用于丢弃过期响应

async function fetchSuggestions(
  query: string,
  cb: (list: { value: string; id: string }[]) => void,
) {
  if (!query) return cb([])
  const current = ++seq
  loading.value = true
  try {
    const res = await api.searchProducts(query) // 远程检索
    if (current !== seq) return // 已有更新的请求，丢弃本次结果
    cb(res.map((item) => ({ value: item.name, id: item.id })))
  } finally {
    if (current === seq) loading.value = false
  }
}

function onSelect(item: { value: string; id: string }) {
  productId.value = item.id // 保存主键而不是只存文本
}
</script>

<template>
  <el-autocomplete
    v-model="keyword"
    :fetch-suggestions="fetchSuggestions"
    :debounce="400"
    :trigger-on-focus="false"
    placeholder="搜索商品名称"
    @select="onSelect"
  />
</template>
```
