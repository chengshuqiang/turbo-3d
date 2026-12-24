---
skill: ant-design-vue
title: Input
category: 数据录入 Data Entry
names: [Input]
summary: 文本输入用 v-model:value 双向绑定，配 allow-clear 与 maxlength 约束输入，回车提交监听 press-enter。
---

# `Input`

> 返回目录：[index.md](../index.md)

## 用途

接收单行文本、密码、搜索等键盘输入，解决数据录入的基本需求。视觉上是带边框的输入框，可带前后缀、图标与清除按钮。

## 何时使用 / 何时不用

- 用：姓名、标题、搜索关键字等单行文本。
- 用：需要前后缀单位或按钮的输入框。
- 不用：多行文本，改用 `Textarea`。
- 不用：选项固定用 `Select`，纯数字用 `InputNumber`。

## 关键 API

| 属性 / 事件 / 插槽    | 说明与取值                 | 默认值或注意事项         |
| --------------------- | -------------------------- | ------------------------ |
| `value`               | 输入值，配 `v-model:value` | 统一用 `v-model:value`   |
| `allowClear`          | 布尔，显示清除按钮         | 模板写 `allow-clear`     |
| `maxlength`           | 最大字符数                 | 与 `showCount` 搭配      |
| `showCount`           | 布尔，显示字数统计         | 单独用意义不大           |
| `@pressEnter`         | 回车事件                   | 事件名写作 `press-enter` |
| `#prefix` / `#suffix` | 前后缀插槽                 | 图标与单位放这里         |

## 使用规范

1. 按需引入 `import { Input } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 双向绑定用 `v-model:value`，用 `v-model` 会拿到事件对象而不是字符串。
3. 限长同时设置 `:maxlength` 与 `show-count`，只设一个用户无感知。
4. 回车触发搜索时监听 `@press-enter`，请求期间加 loading 防重复。
5. 在 `a-form-item` 内不要手写 `status`，让校验规则接管样式。
6. 宽度由栅格或容器控制，不要写死 `width` 导致窄屏溢出。

## 反例

```vue
<!-- 错误：用 v-model 绑定导致值被事件对象覆盖，回车还绑在 keyup 上 -->
<a-input v-model="kw" placeholder="搜索" @keyup.enter="search" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Input } from 'ant-design-vue'
import { SearchOutlined } from '@ant-design/icons-vue'

const kw = ref('')
// 回车触发搜索，空值直接返回
const search = () => {
  if (!kw.value) return
  console.log('搜索', kw.value)
}
</script>

<template>
  <a-input
    v-model:value="kw"
    :maxlength="50"
    show-count
    allow-clear
    placeholder="输入关键字"
    @press-enter="search"
  >
    <template #prefix><search-outlined /></template>
  </a-input>
</template>
```
