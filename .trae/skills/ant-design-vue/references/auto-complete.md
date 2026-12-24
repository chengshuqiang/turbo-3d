---
skill: ant-design-vue
title: AutoComplete
category: 数据录入 Data Entry
names: [AutoComplete]
summary: 输入联想下拉，v-model:value 绑文本，远程联想在 search 里请求并回写 options，注意防抖与竞态。
---

# `AutoComplete`

> 返回目录：[index.md](../index.md)

## 用途

在输入框下方提供候选词，帮助补全输入，同时仍允许录入任意自由文本。视觉上等同 `Input` 加浮动列表，与 `Select` 的区别是值可以是列表外的内容。

## 何时使用 / 何时不用

- 用：搜索建议、历史记录补全。
- 用：邮箱后缀、地址等「可自由输入也可选」的字段。
- 用：远程接口按关键字返回候选。
- 不用：值必须来自固定枚举，改用 `Select` 避免脏数据。
- 不用：多级层级选择，改用 `Cascader` 或 `TreeSelect`。

## 关键 API

| 属性 / 事件 / 插槽        | 说明与取值                   | 默认值或注意事项              |
| ------------------------- | ---------------------------- | ----------------------------- |
| `value`                   | 输入文本，配 `v-model:value` | 纯字符串，不是选项对象        |
| `options`                 | 候选项，含 `value` / `label` | 可插槽自定义渲染              |
| `@search`                 | 输入变化，参数为关键字       | 远程搜索在此发起              |
| `@select`                 | 选中候选                     | 可在此回填其他字段            |
| `filterOption`            | 本地过滤函数或 `false`       | 远程模式必须设 `false`        |
| `allowClear` / `backfill` | 清除按钮 / 选中回填          | `backfill` 需注意与受控值冲突 |

## 使用规范

1. 按需引入 `import { AutoComplete } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 用 `v-model:value` 受控，不要同时写 `value` 与 `@change` 两套逻辑。
3. 远程搜索必须防抖并丢弃过期响应，否则列表会闪回旧结果。
4. 远程模式设置 `:filter-option="false"`，避免本地二次过滤吃掉后端结果。
5. 放进 `a-form-item` 时 `name` 绑字段路径，`rules` 约束必填。
6. 候选项的 `value` 必须稳定唯一，重复值会导致高亮错位。

## 反例

```vue
<!-- 错误：远程搜索却保留本地过滤，也没有防抖 -->
<a-auto-complete v-model:value="kw" :options="list" @search="fetchList" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { AutoComplete } from 'ant-design-vue'

const kw = ref('')
const options = ref<{ value: string }[]>([])
let timer: ReturnType<typeof setTimeout> | null = null

// 防抖后请求，远程模式关闭本地过滤
const onSearch = (text: string) => {
  if (timer) clearTimeout(timer)
  timer = setTimeout(async () => {
    const res = await fetch(`/api/suggest?q=${encodeURIComponent(text)}`)
    options.value = (await res.json()).map((v: string) => ({ value: v }))
  }, 300)
}
</script>

<template>
  <a-auto-complete
    v-model:value="kw"
    :options="options"
    :filter-option="false"
    placeholder="输入关键字联想"
    @search="onSearch"
  />
</template>
```
