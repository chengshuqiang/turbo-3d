---
skill: vueuse
title: useParentElement
category: Elements 元素
names: [useParentElement, useActiveElement]
summary: 响应式获取元素的父级容器或当前获得焦点的元素，用于代理与焦点判断
---

# `useParentElement` / `useActiveElement`

> VueUse（vueuse）· 分类：Elements 元素
> 返回目录：[index.md](../index.md)

## 用途

`useParentElement` 返回某个元素（或其指定祖先选择器）的父级 `HTMLElement` 的响应式引用，用于在子组件里拿到布局容器做尺寸监听或事件代理；`useActiveElement` 返回当前文档中获得焦点的元素，用于判断焦点是否还在弹层内、输入法是否激活。

## 何时使用 / 何时不用

- 用：子组件需要知道自己所在的滚动容器或布局容器。
- 用：需要按父容器做事件代理，避免给每个子项都绑监听。
- 用：判断焦点是否已离开某个区域。
- 不用：模板里能直接 `ref` 的父元素，直接引用更清晰。
- 不用：需要监听尺寸/可见性，直接把结果喂给 `useElementSize` / `useIntersectionObserver`。
- 不用：需要焦点陷阱（模态框 Tab 循环），改用 `useFocusTrap`。

## 签名与返回值

```ts
const parent = useParentElement(element?, selector?)
const active = useActiveElement()
```

| 参数 / 选项                     | 类型              | 说明与默认值                                         |
| ------------------------------- | ----------------- | ---------------------------------------------------- |
| `element`                       | `MaybeElementRef` | 起点元素；省略时使用当前组件根元素                   |
| `selector`                      | `string`          | 向上查找匹配该选择器的祖先，如 `'.scroll-container'` |
| `useActiveElement` 的 `options` | —                 | 可传自定义 `document`（多窗口场景）                  |

`useParentElement` 返回 `Ref<HTMLElement | undefined>`，元素未挂载时为 `undefined`；`useActiveElement` 返回 `Ref<Element | null>`。事件监听随组件卸载自动移除。

## 使用规范

1. 返回值在首次渲染时可能为 `undefined`，消费前判空，否则会踩到 `null` 属性报错。
2. 用 `selector` 找祖先时依赖 DOM 结构，样式改类名后静默失效，建议用稳定的语义化类名或 `data-*` 属性。
3. 拿到父节点只为了测量尺寸时，直接把 `parent` 传给 `useElementSize`，别自己再套一层 `watch`。
4. `useActiveElement` 在 `iframe` 内部时只反映当前文档的焦点，跨 iframe 拿不到。
5. 焦点变化非常频繁（每次点击、Tab 都触发），回调里避免做重活。
6. 判断"点击是否在弹窗外"不要只靠 `useActiveElement`，用 `onClickOutside` 更准确。
7. 隐藏的输入框（如文件选择）也会成为 activeElement，判断业务焦点时需过滤 `input[type=file]` 之类。
8. SSR 安全：服务端没有 DOM 与焦点，两者都只在客户端有意义。

## 反例

```ts
// 错误：不判空直接用父节点
const parent = useParentElement(el)
watchEffect(() => {
  parent.value.scrollTop = 0
}) // 首次渲染即报错

// 错误：用 activeElement 判断"点在外面"，焦点在 body 时也返回 body，逻辑不成立
```

## 示例

```vue
<script setup lang="ts">
import { useActiveElement, useElementSize, useParentElement } from '@vueuse/core'
import { computed, useTemplateRef } from 'vue'

const anchorEl = useTemplateRef<HTMLElement>('anchor')
// 向上找最近的滚动容器
const scrollContainer = useParentElement(anchorEl, '.scroll-container')
const { height } = useElementSize(scrollContainer)

// 焦点判断：输入框聚焦时不收起提示
const activeElement = useActiveElement()
const isTyping = computed(() => {
  const el = activeElement.value as HTMLElement | null
  if (!el) return false
  return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable
})

function scrollToTop() {
  if (scrollContainer.value) scrollContainer.value.scrollTop = 0
}
</script>

<template>
  <div class="scroll-container">
    <div ref="anchor">容器高度：{{ Math.round(height) }}px</div>
    <button @click="scrollToTop">回到顶部</button>
    <p v-if="isTyping">正在输入…</p>
  </div>
</template>
```
