---
skill: ant-design-vue
title: Textarea
category: 数据录入 Data Entry
names: [Textarea, Input.TextArea]
summary: 多行文本用 v-model:value 配 auto-size 自适应高度，限长用 show-count 与 maxlength，回车需区分换行。
---

# `Textarea` / `Input.TextArea`

> 返回目录：[index.md](../index.md)

## 用途

接收多行文本（备注、描述、留言），解决单行输入框无法容纳长内容的问题。视觉上是可纵向扩展的文本区域，可带字数统计。

## 何时使用 / 何时不用

- 用：备注、描述、原因说明等长文本字段。
- 用：需要多行换行排版的输入。
- 不用：单行短文本，改用 `Input`。
- 不用：富文本编辑（加粗、图片），需专门的富文本组件。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                    | 默认值或注意事项           |
| ------------------ | ----------------------------- | -------------------------- |
| `value`            | 文本值，配 `v-model:value`    | 统一用 `v-model:value`     |
| `autoSize`         | 布尔或 `{ minRows, maxRows }` | 模板写 `auto-size`         |
| `maxlength`        | 最大字符数                    | 与 `showCount` 搭配        |
| `showCount`        | 布尔，显示字数统计            | 单独用意义不大             |
| `rows`             | 固定行数                      | 与 `autoSize` 不要同时设置 |
| `@pressEnter`      | 回车事件                      | 默认不阻止换行             |

## 使用规范

1. 按需引入 `import { Input } from 'ant-design-vue'` 后使用 `Input.TextArea`，或全量注册，二选一。
2. `rows` 与 `auto-size` 不要同时使用，否则高度行为不可预期。
3. `auto-size` 必须设 `maxRows`，否则长文本把页面撑得过长。
4. 限长同时设置 `:maxlength` 与 `show-count`，只设一个用户无感知。
5. 回车提交（如聊天）要判断 `shiftKey`，避免破坏正常换行。
6. 后端字段长度与前端 `maxlength` 保持一致，防止提交时报错。

## 反例

```vue
<!-- 错误：同时设 rows 与 auto-size，且没有最大行数限制 -->
<a-textarea v-model:value="remark" :rows="3" auto-size />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Input } from 'ant-design-vue'

const remark = ref('')
// 回车直接提交，Shift+Enter 保留换行
const onSubmit = (e: KeyboardEvent) => {
  if (e.shiftKey) return
  e.preventDefault()
  console.log('提交', remark.value)
}
</script>

<template>
  <a-textarea
    v-model:value="remark"
    :auto-size="{ minRows: 2, maxRows: 6 }"
    :maxlength="200"
    show-count
    placeholder="请输入备注，Shift+Enter 换行"
    @press-enter="onSubmit"
  />
</template>
```
