---
skill: vueuse
title: useElementHover
category: Sensors 传感器 / 输入
names: [useElementHover, useElementByPoint, useFocus, useFocusWithin]
summary: 读取元素悬浮、鼠标命中、聚焦与内部聚焦状态，用于交互态样式与浮层控制
---

# `useElementHover` / `useElementByPoint` / `useFocus` / `useFocusWithin`

> VueUse（vueuse）· 分类：Sensors 传感器 / 输入
> 返回目录：[index.md](../index.md)

## 用途

`useElementHover` 给出元素是否被悬浮（含延迟收起的浮层逻辑），`useFocus` 给出元素是否聚焦，`useFocusWithin` 判断焦点是否在元素内部（含子元素），`useElementByPoint` 反查某个坐标下的元素。用于悬停菜单、表单校验样式、点击外部关闭时判断焦点归属。

## 何时使用 / 何时不用

- 用：悬浮卡片需要延迟显示/隐藏，避免鼠标穿过间隙时闪动。
- 用：输入框聚焦时高亮整块字段（含前后缀图标）。
- 用：判断焦点是否仍在弹层内，决定是否关闭。
- 用：拖放或画布中根据坐标找命中元素。
- 不用：纯 CSS `:hover` / `:focus-within` 就能表达的样式，交给 CSS 更省。
- 不用：需要完整的焦点陷阱（模态框 Tab 循环），改用 `useFocusTrap`。
- 不用：需要判断点击是否落在外部，改用 `onClickOutside`。

## 签名与返回值

```ts
const isHovered = useElementHover(target, options?)
const isFocused = useFocus(target)
const isFocusWithin = useFocusWithin(target)
const el = useElementByPoint({ x, y })
```

| 参数 / 选项          | 类型               | 说明与默认值                                               |
| -------------------- | ------------------ | ---------------------------------------------------------- |
| `target`             | `MaybeElementRef`  | 目标元素，未挂载时状态恒为 `false`                         |
| `options.delayEnter` | `number`           | `useElementHover` 进入延迟，默认 `0` 毫秒                  |
| `options.delayLeave` | `number`           | `useElementHover` 离开延迟，浮层常用 100~200 毫秒          |
| `{ x, y }`           | `MaybeRef<number>` | `useElementByPoint` 的坐标源，返回命中的 `Element \| null` |

返回值均为响应式（`Ref<boolean>` / `Ref<Element | null>`），事件监听随组件卸载自动移除。

## 使用规范

1. 触屏设备没有 hover 语义，用悬浮态承载的功能按钮在移动端不可达，必须同时提供点击入口。
2. `delayLeave` 是浮层不闪动的关键：悬浮按钮与浮层之间有间隙时必须给延迟，否则无法移入。
3. `useElementHover` 只在指针事件有效，`pointer-events: none` 的元素永远为 `false`。
4. `useFocus` 监听 `focus` / `blur` 且默认不冒泡丢失，`useFocusWithin` 才能覆盖子元素聚焦，按需选择。
5. `useElementByPoint` 每帧查 DOM 命中，性能敏感场景要用 `useRafFn` 合并或节流。
6. SSR 安全：初始值都是 `false`，不要据此隐藏首屏关键内容。
7. 浮层关闭逻辑不要只依赖 hover，键盘用户 Tab 进去后无法保持，需同时监听 `useFocusWithin`。
8. 卸载时不清理的浮层定时器会残留，使用 `delayLeave` 时确保组件销毁即失效。

## 反例

```ts
// 错误：用 hover 承载唯一的删除入口，移动端无法触发
const isHovered = useElementHover(rowEl) // 模板中 v-show="isHovered" 放删除按钮

// 错误：进出无延迟，鼠标穿过间隙浮层立即消失
const isHovered = useElementHover(menuEl)
```

## 示例

```vue
<script setup lang="ts">
import { useElementHover, useFocusWithin } from '@vueuse/core'
import { computed, useTemplateRef } from 'vue'

const trigger = useTemplateRef<HTMLButtonElement>('trigger')
const panel = useTemplateRef<HTMLDivElement>('panel')

// 进入立即显示，离开延迟 150ms，方便鼠标移入浮层
const hoverTrigger = useElementHover(trigger, { delayEnter: 0, delayLeave: 150 })
const hoverPanel = useElementHover(panel, { delayLeave: 150 })

// 键盘用户：焦点还在浮层内时不能关闭
const focusInPanel = useFocusWithin(panel)

const open = computed(() => hoverTrigger.value || hoverPanel.value || focusInPanel.value)
</script>

<template>
  <button ref="trigger" aria-haspopup="true" :aria-expanded="open">更多操作</button>
  <div v-show="open" ref="panel" role="menu" class="menu">
    <button role="menuitem">重命名</button>
    <button role="menuitem">删除</button>
  </div>
</template>
```
