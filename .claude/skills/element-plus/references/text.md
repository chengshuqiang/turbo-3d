---
skill: element-plus
title: Text
category: 基础 / 布局 / 配置
names: [Text]
summary: 文本排版组件，只负责 type/size/tag 与单行截断，不承担提示与操作
---

# `Text`

> Element Plus（element-plus）· 分类：基础 / 布局 / 配置 · [返回目录](../index.md)

## 用途

给一段文字套上统一的语义色（`type`）、字号（`size`）与标签（`tag`），并提供 `truncated` 单行省略。它替代的是零散的 `class="text-muted"` 写法，让文本层级与主题保持一致。

## 何时使用 / 何时不用

- 用：次要说明文字需要统一灰色（`type="info"`）。
- 用：详情里的辅助信息需要更小字号（`size="small"`）。
- 用：长文本需要单行省略，配合 `Tooltip` 展示全文。
- 不用：表达错误 / 风险信息，用 `Alert`；只改颜色不要用 `type="danger"` 冒充错误提示。
- 不用：需要点击跳转，用 `Link`；需要执行动作，用 `Button`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                                            | 默认值或注意事项               |
| ------------------ | ----------------------------------------------------- | ------------------------------ |
| `type`             | `primary` / `success` / `warning` / `danger` / `info` | 表达语义色，不要滥用 `danger`  |
| `size`             | `large` / `default` / `small`                         | 与相邻文字保持一致             |
| `tag`              | 渲染的标签名，如 `span` / `p` / `strong`              | 默认 `span`；段落语义用 `p`    |
| `truncated`        | 单行省略                                              | 需要父级有确定宽度才生效       |
| `#default`         | 文本内容                                              | 只放纯文本，复杂结构用普通标签 |

## 使用规范

1. `truncated` 必须配合固定或受限宽度（列宽、`max-width`），否则没有参照不会触发省略。
2. 单行截断后必须提供全文入口：包 `Tooltip` 或用 `Link` 跳到详情，避免信息永久丢失。
3. `type="danger"` 只用于真正的错误 / 危险信息，普通弱化文字用 `info`。
4. 需要语义结构时显式设 `tag`（如段落用 `p`、强调用 `strong`），默认 `span` 不传递语义。
5. 不要用 `Text` 承载可点击内容，交互一律交给 `Link` / `Button`。
6. 文本颜色由 `type` 决定，不要再用 `style="color"` 覆盖，主题切换会失效。

## 反例

```vue
<!-- 错误：截断后没有全文入口，用户永远看不到完整内容；父级也没有宽度限制 -->
<el-text truncated>{{ order.remark }}</el-text>
```

## 示例

```vue
<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ remark: string; updatedAt: string }>()
const isLong = computed(() => props.remark.length > 20)
</script>

<template>
  <div class="cell">
    <!-- 截断 + Tooltip 全文 -->
    <el-tooltip :content="remark" :disabled="!isLong" placement="top">
      <el-text truncated class="ellipsis">{{ remark }}</el-text>
    </el-tooltip>

    <el-text type="info" size="small" tag="p">更新于 {{ updatedAt }}</el-text>
  </div>
</template>

<style scoped>
.cell {
  max-width: 320px; /* 截断需要宽度参照 */
}
.ellipsis {
  display: block;
}
</style>
```
