---
skill: element-plus
title: InputTag
category: 表单（Form）
names: [InputTag]
summary: 标签式多值输入，v-model 为字符串数组，需自行去重与限制数量
---

# `InputTag`

> Element Plus（element-plus）· 分类：表单（Form） · [返回目录](../index.md)

## 用途

在一个输入框内连续录入多个短文本，每按一次回车生成一个可删除的标签，值以字符串数组形式收集。适合录入标签、关键词、邮箱列表、排除词等松散多值数据。

## 何时使用 / 何时不用

- 用：给内容打标签，允许用户自由输入新标签。
- 用：批量录入关键词、域名、白名单（值本身不需要从枚举中选）。
- 用：需要限制最多 N 个（`:max`）的短文本集合。
- 不用：可选值来自固定枚举，用 `Select` 的 `multiple`，能保证取值合法。
- 不用：需要「输入 + 联想已有项」，用 `Autocomplete` 或 `Select` 的 `allow-create` + `filterable`。

## 关键 API

| 属性 / 事件 / 插槽         | 说明与取值                        | 默认值或注意事项                   |
| -------------------------- | --------------------------------- | ---------------------------------- |
| `v-model`                  | 字符串数组                        | 必须是数组，传字符串不会生效       |
| `max`                      | 最多标签数                        | 达到上限后输入框禁用，需给出提示   |
| `trigger`                  | 生成标签的按键                    | 默认回车；具体可选值以安装版本为准 |
| `clearable`                | 一键清空全部标签                  | 默认 `false`                       |
| `disabled`                 | 禁用                              | 只读展示时建议改用 `Tag` 列表      |
| `tag-type`                 | 标签类型（`success` / `info` 等） | 影响观感，全站保持一致             |
| `@change`                  | 标签集合变化 `(value)`            | 去重、格式校验放这里               |
| `@add-tag` / `@remove-tag` | 新增 / 移除单个标签               | 需要在添加时校验并拒绝非法值时使用 |

## 使用规范

1. `v-model` 必须是数组，且元素为字符串；混入数字类型会导致删除时匹配失败。
2. 必须自行去重与去空白（`trim`），组件不会阻止重复项，提交后会产生脏数据。
3. 自由文本不能直接当枚举值入库；需要与后端枚举对齐时改用 `Select` 或提交前做映射校验。
4. `:max` 达到上限时必须给用户提示（文案或 `Tooltip`），否则输入框突然不可输入会被当成 bug。
5. 长列表场景给容器设置最大高度并允许换行，标签超过 2 行会挤压表单布局。
6. 校验规则用 `type: 'array'`，并校验每个元素的长度与格式，不要只校验数组非空。

## 反例

```vue
<!-- 错误：没有去重也没有格式校验，用户能把空串和重复标签提交到后端 -->
<el-input-tag v-model="tags" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

const tags = ref<string[]>(['vue', 'element-plus'])

// 添加时去空白、去重，非法值拒绝
function onAddTag(value: string) {
  const text = value.trim()
  if (!text) return false
  if (tags.value.includes(text)) {
    ElMessage.warning('标签已存在')
    return false
  }
  if (text.length > 12) {
    ElMessage.warning('单个标签不超过 12 个字符')
    return false
  }
  return true
}

function onRemoveTag(value: string) {
  tags.value = tags.value.filter((item) => item !== value)
}
</script>

<template>
  <el-input-tag
    v-model="tags"
    :max="6"
    clearable
    tag-type="info"
    placeholder="输入标签后回车"
    @add-tag="onAddTag"
    @remove-tag="onRemoveTag"
  />
  <p>已选 {{ tags.length }} / 6</p>
</template>
```
