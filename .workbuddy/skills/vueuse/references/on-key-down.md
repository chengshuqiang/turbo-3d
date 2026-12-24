---
skill: vueuse
title: onKeyDown
category: Sensors 传感器 / 输入
names: [onKeyDown, onKeyUp, onKeyPressed, onStartTyping]
summary: 监听全局按键按下、抬起、单次按下与"开始打字"事件，用于快捷键与搜索聚焦
---

# `onKeyDown` / `onKeyUp` / `onKeyPressed` / `onStartTyping`

> VueUse（vueuse）· 分类：Sensors 传感器 / 输入
> 返回目录：[index.md](../index.md)

## 用途

三者的差别在触发时机：`onKeyDown` 在按住期间**重复**触发，`onKeyUp` 在松手时触发，`onKeyPressed` 每次按下只触发一次（忽略系统重复）。`onStartTyping` 在用户"开始打字"（按下可打印字符且焦点不在输入框）时触发，用于一键聚焦搜索框。

## 何时使用 / 何时不用

- 用：需要"按住方向键连续移动"的效果，用 `onKeyDown`。
- 用：需要"按一次触发一次"（Esc、Enter、空格），用 `onKeyPressed`。
- 用：需要按任意键快速聚焦搜索框，用 `onStartTyping`。
- 用：需要在松开按键时结束某个状态，用 `onKeyUp`。
- 不用：元素内的按键交互，用模板 `@keydown.enter` 等修饰符更直观。
- 不用：组合键（Ctrl+K），用 `useMagicKeys`。
- 不用：需要按键状态持续读取（是否按住 Shift），用 `useKeyModifier`。

## 签名与返回值

```ts
const stop = onKeyDown('ArrowDown', handler, options?)
const stop2 = onKeyPressed('Escape', handler)
const stop3 = onStartTyping((e) => focusSearch())
```

| 参数 / 选项         | 类型                         | 说明与默认值                                |
| ------------------- | ---------------------------- | ------------------------------------------- |
| `key`               | `string \| string[]`         | 键名，可用 `'a'`、`'Escape'`、`'ArrowDown'` |
| `handler`           | `(e: KeyboardEvent) => void` | 处理函数，`onKeyUp` 的同名参数为松开事件    |
| `options.eventName` | `string`                     | 底层监听的事件，默认 `'keydown'`            |
| `options.target`    | `EventTarget`                | 监听目标，默认 `window`                     |

均返回 `stop()` 用于手动解绑；在组件内自动随卸载解除。`onStartTyping` 无需传入按键名。

## 使用规范

1. 全局监听会命中输入框内的按键，处理前必须判断 `e.target` 是否为输入态，否则会劫持用户输入。
2. `onKeyDown` 会因系统按键重复而连续触发，做"按一次"逻辑时用 `onKeyPressed` 或自行判 `e.repeat`。
3. 键名区分大小写，字母键用小写（`'a'`），特殊键使用标准名（`'Escape'`、`'Enter'`），写错静默失效。
4. 需要阻止浏览器默认行为时在回调里 `e.preventDefault()`，但要在确认命中目标后才调用。
5. 需要多键同时命中时传数组（`['Enter', 'NumpadEnter']`），不要写多个监听重复处理。
6. `onStartTyping` 只对可打印字符生效，不会在按住修饰键时触发，且焦点已在输入框内时不会触发。
7. SSR 安全：都依赖 `window` 键盘事件，服务端不会执行，但 `setup` 顶层调用不会报错。
8. 弹层内的快捷键要随显隐启用/停用，常驻监听会在弹层关闭后仍然响应。

## 反例

```ts
// 错误：不判断输入态，用户在输入框里打字就被快捷键拦截
onKeyPressed('Escape', () => {
  router.back()
})

// 错误：用 onKeyDown 做"按一次"逻辑，长按会连续触发十几次
onKeyDown('Enter', () => {
  submit()
})
```

## 示例

```ts
import { onKeyDown, onKeyPressed, onStartTyping } from '@vueuse/core'
import { ref, useTemplateRef } from 'vue'

const searchEl = useTemplateRef<HTMLInputElement>('search')
const isTyping = (e: KeyboardEvent) => {
  const el = e.target as HTMLElement | null
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)
}

// 任意键开始输入时聚焦搜索框（输入框内不会触发）
onStartTyping(() => searchEl.value?.focus())

// 每次按下只触发一次
onKeyPressed('Escape', (e) => {
  if (isTyping(e)) return
  closePanel()
})

// 需要连续响应的场景（长按左右键切换图片）
onKeyDown(['ArrowLeft', 'ArrowRight'], (e) => {
  if (isTyping(e)) return
  e.preventDefault()
  e.key === 'ArrowLeft' ? prevImage() : nextImage()
})
```

```vue
<template>
  <input ref="search" type="search" placeholder="按任意键聚焦" />
</template>
```
