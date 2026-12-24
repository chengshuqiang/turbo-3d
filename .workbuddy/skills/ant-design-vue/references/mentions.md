---
skill: ant-design-vue
title: Mentions
category: 数据录入 Data Entry
names: [Mentions]
summary: 输入 @ 触发提及候选，v-model:value 是纯文本，被提及者 id 需在 select 事件里单独收集。
---

# `Mentions`

> 返回目录：[index.md](../index.md)

## 用途

在评论、备注等输入中支持 @ 提及某人或某物，解决协作场景的指向性表达问题。视觉上是文本域加浮出的候选列表，选中后插入高亮片段。

## 何时使用 / 何时不用

- 用：评论、工单回复中 @ 同事。
- 用：候选来自接口，需要按关键字远程搜索。
- 不用：只是普通多行输入，改用 `Textarea`。
- 不用：需要把提及对象作为结构化数据提交，建议自研富文本。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                   | 默认值或注意事项       |
| ------------------ | ---------------------------- | ---------------------- |
| `value`            | 输入文本，配 `v-model:value` | 结果为纯字符串         |
| `options`          | 候选项，含 `value` / `label` | 可异步更新             |
| `prefix`           | 触发前缀，默认 `@`           | 可传字符串或数组       |
| `split`            | 提及结束的分隔符             | 影响解析边界           |
| `@select`          | 选中候选项                   | 记录被提及者 id 时使用 |
| `@search`          | 前缀后输入变化               | 远程搜索在此发起       |

## 使用规范

1. 按需引入 `import { Mentions } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 提交的是纯文本，被提及者 id 必须在 `@select` 里单独收集成数组。
3. 不要用昵称反查用户，昵称可重复，重名会导致通知发错人。
4. 远程搜索做防抖并丢弃过期请求，防止候选列表闪回。
5. `prefix` 与 `split` 改动会影响已存文本的解析，历史数据需兼容旧规则。
6. 候选为空时给 `notFoundContent` 文案，避免用户以为卡住。

## 反例

```vue
<!-- 错误：只保存文本，靠昵称在提交时反查用户 id，重名会通知错人 -->
<a-mentions v-model:value="content" :options="users" @change="saveText" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Mentions } from 'ant-design-vue'

const content = ref('')
const ids = ref<string[]>([])
// 用户 id 在 select 时单独收集，不依赖文本解析
const users = [
  { value: 'u1', label: '张三' },
  { value: 'u2', label: '李四' },
]
const onSelect = (opt: any) => {
  if (!ids.value.includes(opt.value)) ids.value.push(opt.value)
}
</script>

<template>
  <a-mentions v-model:value="content" :options="users" prefix="@" @select="onSelect" />
</template>
```
