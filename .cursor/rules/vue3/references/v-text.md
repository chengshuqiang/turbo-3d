---
skill: vue3
title: v-text
category: 内置指令
names: [v-text]
summary: 以 textContent 写入纯文本，自动转义且覆盖元素原有内容
---

# `v-text`

> 返回目录：[index.md](../index.md)

## 用途

把表达式结果作为纯文本写入元素的 `textContent`，内容会被自动转义，不会解析成 HTML。
属于内置指令，与插值的区别是它会覆盖元素内的全部子节点。

## 何时使用 / 何时不用

- 用：渲染可能包含 `<`、`>` 等字符的纯文本。
- 用：需要整块替换元素文本，避免插值残留空白。
- 用：配合 `v-pre` 展示模板字符串原文。
- 不用：需要在文本中穿插其他元素，用插值。
- 不用：需要渲染富文本，用消毒后的 `v-html`。

## 签名与返回值

```vue
<span v-text="message" />
<span>{{ message }}</span>
<!-- 等价写法 -->
```

无返回值；设置的是 `textContent`，元素原有子节点会被整体替换。

| 参数 / 选项 | 类型               | 说明与默认值                      |
| ----------- | ------------------ | --------------------------------- |
| 表达式      | `string \| number` | `null`/`undefined` 渲染为空字符串 |
| 子节点      | —                  | 使用后元素内的模板子节点被覆盖    |
| 转义        | 自动               | 不会解析 HTML 标签                |

## 使用规范

1. 它会覆盖元素内所有子节点，不要与子元素混用。
2. 文本内容来自用户输入时它是安全选择，不需要额外转义。
3. 需要在文本中插入图标或链接时改用插值或拆成多个元素。
4. `null` 与 `undefined` 会渲染为空，需要占位时用默认值兜底。
5. 数值会被转成字符串，格式化逻辑放在 `computed` 中处理。
6. SSR 输出与客户端一致，不会产生 hydration 差异。

## 反例

```vue
<!-- 错误：期望标签被渲染，实际输出的是转义后的纯文本 -->
<span v-text="'<b>加粗</b>'" />

<!-- 错误：与子元素混用，子元素被整体覆盖 -->
<span v-text="label"><i class="icon" /></span>
```

## 示例

```vue
<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ raw: string; fallback?: string }>()

// 格式化在 computed 中完成，模板只负责输出
const text = computed(() => props.raw?.trim() || props.fallback || '-')
</script>

<template>
  <div class="cell">
    <!-- 纯文本输出，用户输入中的尖括号会被安全转义 -->
    <span v-text="text" />
  </div>
</template>
```
