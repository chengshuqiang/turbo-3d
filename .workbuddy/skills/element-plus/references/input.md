---
skill: element-plus
title: Input
category: 表单（Form）
names: [Input]
summary: 文本输入基础控件，支持前后缀、清空、字数限制与自适应高度多行文本
---

# `Input`

> Element Plus（element-plus）· 分类：表单（Form） · [返回目录](../index.md)

## 用途

最基础的单行 / 多行文本输入控件，承载用户名、标题、备注、搜索词等所有文本型字段。支持前缀后缀图标、清空按钮、字数统计、密码可见切换，以及 `type="textarea"` 的自适应高度。

## 何时使用 / 何时不用

- 用：任意自由文本录入，`v-model` 双向绑定。
- 用：需要字数限制与实时剩余字数（`maxlength` + `show-word-limit`）。
- 用：多行备注用 `type="textarea"` 配 `:autosize="{ minRows: 3, maxRows: 6 }"`。
- 用：需要带按钮的复合输入（搜索 + 按钮），用 `#append` 插槽。
- 不用：需要在候选中选择，用 `Select`；数值用 `InputNumber`；多值标签用 `InputTag`。

## 关键 API

| 属性 / 事件 / 插槽                | 说明与取值                       | 默认值或注意事项                          |
| --------------------------------- | -------------------------------- | ----------------------------------------- |
| `v-model`                         | 输入文本                         | 只绑 `:value` 不监听会变成只读            |
| `type`                            | `text` / `textarea` / `password` | 默认 `text`                               |
| `clearable`                       | 显示清空按钮                     | 默认 `false`，清空后值为 `''`             |
| `maxlength` + `show-word-limit`   | 字数限制与计数                   | 必须成对使用，计数才会显示                |
| `show-password`                   | 密码可见切换                     | 默认 `false`，配合 `type="password"`      |
| `autosize`                        | 多行自适应高度                   | 仅 `textarea` 生效，建议给 `maxRows` 上限 |
| `@input` / `@change`              | 输入 / 失焦提交时触发            | `change` 在失焦或回车时触发，适合校验     |
| `#prefix` / `#suffix` / `#append` | 前后缀与附加区插槽               | 图标按钮必须配 `aria-label`               |

## 使用规范

1. 必须用 `v-model`，只写 `:value` 而不监听 `@input` 输入不会同步（常见于手写受控逻辑时的遗漏）。
2. 限制长度时 `maxlength` 与 `show-word-limit` 必须成对使用，只设一个用户感知不到上限。
3. 表单里的输入框交给 `FormItem` 的 `prop` 驱动校验，不要再手动调 `validate`。
4. `type="number"` 不要用于金额与标识类数字，改用 `InputNumber` 或字符串 `Input`。
5. `textarea` 必须给 `autosize` 的 `maxRows` 上限，否则长文本会把布局撑破并出现双层滚动条。
6. 搜索框的空值处理要显式：`clearable` 清空后立即触发查询，不能等用户再按回车。

## 反例

```vue
<!-- 错误：只绑了 :value 没监听 @input，输入框可以打字但模型永远不变 -->
<el-input :value="form.name" placeholder="请输入名称" />
```

## 示例

```vue
<script setup lang="ts">
import { reactive } from 'vue'
import { Search } from '@element-plus/icons-vue'

const form = reactive({ keyword: '', remark: '' })

function onSearch() {
  const keyword = form.keyword.trim()
  if (!keyword) return // 空关键词不请求
  // 真实项目：await api.search(keyword)
}
</script>

<template>
  <el-input
    v-model="form.keyword"
    placeholder="搜索订单号 / 客户名"
    :prefix-icon="Search"
    clearable
    maxlength="50"
    show-word-limit
    @clear="onSearch"
    @keyup.enter="onSearch"
  />

  <el-input
    v-model="form.remark"
    type="textarea"
    :autosize="{ minRows: 3, maxRows: 6 }"
    maxlength="200"
    show-word-limit
    placeholder="补充说明（选填）"
  />
</template>
```
