---
skill: element-plus
title: Mention
category: 表单（Form）
names: [Mention]
summary: @提及输入控件，按下 prefix 触发候选浮层，但值仍是普通字符串需自行解析
---

# `Mention`

> Element Plus（element-plus）· 分类：表单（Form） · [返回目录](../index.md)

## 用途

在文本域里输入 `@` 时弹出候选人列表，选中后把名字插入正文，常用于评论、工单回复、协作备注。注意它只负责「插入文本」，`v-model` 始终是完整字符串，被提及者的 ID 不会被结构化保存。

## 何时使用 / 何时不用

- 用：评论、动态、工单回复中需要 @ 某人。
- 用：输入 `@` 或自定义前缀触发候选人浮层，需要远程搜索候选人。
- 用：只需要在正文里补充人名，后端按名字或额外解析即可。
- 不用：需要结构化保存被选中的对象（ID 数组），改用 `Select` 多选或 `InputTag`。
- 不用：只是输入多个标签值，用 `InputTag`。

## 关键 API

| 属性 / 事件 / 插槽    | 说明与取值                         | 默认值或注意事项                           |
| --------------------- | ---------------------------------- | ------------------------------------------ |
| `v-model`             | 完整文本字符串                     | 不是被提及者列表，需自行解析               |
| `options`             | 候选数组，每项含 `value` / `label` | 必须有唯一 `value`，否则插入的文本无法区分 |
| `prefix`              | 触发字符                           | 默认 `@`，全站保持一致                     |
| `split`               | 插入后追加的分隔字符               | 默认空格，影响解析时的截取边界             |
| `whole`               | 是否必须先有分隔符才触发           | 默认 `false`，与 `split` 取值相关          |
| `filter-option`       | 自定义过滤逻辑                     | 远程搜索时在这里发请求或过滤               |
| `loading`             | 候选加载中                         | 远程搜索时必须回填，避免用户以为卡死       |
| `@search` / `@select` | 搜索 / 选中回调                    | `@select` 拿到选项后可记录 ID              |

## 使用规范

1. 必须明确「值只是字符串」这一前提：需要关联用户 ID 时，在 `@select` 里另存一份映射，不能只靠文本解析。
2. 解析提及者时按 `prefix` + `split` 的规则截取，`split` 改动会直接破坏解析结果，升级前先确认。
3. 远程候选必须防抖并回填 `:loading`，候选人上千时只返回前 20 条。
4. 候选人 `label` 必须唯一或追加部门信息，否则用户无法区分同名的人。
5. 后端存正文前要把提及渲染成安全文本，禁止把用户输入直接当 HTML 渲染，避免 XSS。
6. 表单校验按字符串长度校验即可；如需「至少提及一人」，用解析结果自定义 validator。

## 反例

```vue
<!-- 错误：把 Mention 当多值输入用，期望 v-model 是数组，实际始终是字符串 -->
<script setup lang="ts">
const users = ref<string[]>([]) // 类型错误：Mention 输出的是字符串
</script>
<el-mention v-model="users" :options="options" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

const content = ref('')
const loading = ref(false)
const options = ref<{ value: string; label: string }[]>([])
// 单独保存「正文中出现的用户」，供提交时使用
const mentioned = ref<string[]>([])

async function onSearch(pattern: string) {
  loading.value = true
  try {
    options.value = await api.searchUsers(pattern) // 返回 { value: userId, label: userName }
  } finally {
    loading.value = false
  }
}

function onSelect(option: { value: string; label: string }) {
  if (!mentioned.value.includes(option.value)) {
    mentioned.value.push(option.value)
  }
}
</script>

<template>
  <el-mention
    v-model="content"
    :options="options"
    :loading="loading"
    prefix="@"
    split=" "
    type="textarea"
    placeholder="输入 @ 可提及同事"
    @search="onSearch"
    @select="onSelect"
  />
</template>
```
