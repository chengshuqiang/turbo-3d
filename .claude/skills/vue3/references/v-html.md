---
skill: vue3
title: v-html
category: 内置指令
names: [v-html]
summary: 以 innerHTML 方式渲染字符串，只能用于已消毒的可信内容
---

# `v-html`

> 返回目录：[index.md](../index.md)

## 用途

把字符串当作 HTML 写入元素，用于渲染后端返回的富文本内容。
属于内置指令，直接操作 `innerHTML`，是 XSS 风险最高的模板能力，必须严格限制来源。

## 何时使用 / 何时不用

- 用：渲染经过服务端消毒的富文本（公告、文章正文）。
- 用：渲染可信来源且已白名单过滤的 HTML 片段。
- 用：邮件预览等确需保留 HTML 结构的场景。
- 不用：渲染用户输入的纯文本，用 `v-text` 或插值。
- 不用：需要 Markdown 渲染，先转成结构化数据再用组件渲染。

## 签名与返回值

```vue
<div v-html="trustedHtml" />
```

无返回值；内容会替换元素的全部子节点，模板中写的子元素会被丢弃。

| 参数 / 选项 | 类型     | 说明与默认值                                      |
| ----------- | -------- | ------------------------------------------------- |
| 表达式      | `string` | 直接作为 `innerHTML`，`null`/`undefined` 渲染为空 |
| 子节点      | —        | 使用该指令后元素内的模板子节点失效                |
| 风险        | XSS      | 不做任何转义或过滤，来源必须可信                  |

## 使用规范

1. 内容必须来自可信来源或经过专业库消毒（如 DOMPurify），绝不直接拼用户输入。
2. 与插值不能共存，写成 `v-html` 后元素内的子节点会被覆盖，不要同时写。
3. 拼接 HTML 时不要用字符串模板塞变量，改用消毒后的完整片段。
4. 富文本中的 `script`、`on*` 属性、`javascript:` 链接必须在消毒阶段移除。
5. 渲染后的事件不会绑定 Vue 处理器，需要交互时用事件委托并在卸载时解绑。
6. SSR 中同样会输出原始 HTML，服务端也必须执行同一套消毒逻辑。

## 反例

```vue
<!-- 错误：直接渲染用户评论，典型的存储型 XSS -->
<div v-html="comment.content" />

<!-- 错误：拼接变量后再渲染，绕过任何既有过滤 -->
<div v-html="`<b>${user.name}</b>`" />
```

## 示例

```vue
<script setup lang="ts">
import { computed } from 'vue'
import DOMPurify from 'dompurify'

const props = defineProps<{ html: string }>()

// 统一在这里消毒，模板只负责渲染
const safeHtml = computed(() =>
  DOMPurify.sanitize(props.html, {
    ALLOWED_TAGS: ['p', 'strong', 'em', 'a', 'ul', 'li'],
    ALLOWED_ATTR: ['href', 'title'],
  }),
)
</script>

<template>
  <article class="rich-text" v-html="safeHtml" />
</template>
```
