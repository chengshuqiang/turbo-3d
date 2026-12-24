---
skill: vueuse
title: useKeyModifier
category: Sensors 传感器 / 输入
names: [useKeyModifier, useMagicKeys]
summary: 读取 Shift、Ctrl、Alt 等修饰键状态，并按组合键触发快捷键逻辑
---

# `useKeyModifier` / `useMagicKeys`

> VueUse（vueuse）· 分类：Sensors 传感器 / 输入
> 返回目录：[index.md](../index.md)

## 用途

`useKeyModifier('ctrl')` 返回修饰键当前是否按下（`true` / `false` / `null`），用于"按住 Ctrl 点击多选"这类交互；`useMagicKeys()` 提供类似 `key.ctrl_s`、`key.shift` 的响应式按键状态，用于全局快捷键（保存、命令面板、快捷键提示）。

## 何时使用 / 何时不用

- 用：需要组合键（`Ctrl/Cmd + S`、`Shift + 点击`）触发行为。
- 用：需要在 UI 上提示"按 Shift 可多选"并实时反映按下状态。
- 用：需要读取当前按住的修饰键做批量操作。
- 不用：单一按键、只在元素内生效的快捷键，用 `onKeyStroke` / `@keydown` 更简单。
- 不用：输入框内的按键处理，原生事件 + `@keydown.enter` 就够。
- 不用：需要完整的键盘导航与焦点管理，用组件库或 `useFocusTrap`。

## 签名与返回值

```ts
const ctrl = useKeyModifier('ctrl') // Ref<boolean | null>
const keys = useMagicKeys({ passive: false }) // 代理对象
const save = keys.ctrl_s // ComputedRef<boolean>
```

| 参数 / 选项       | 类型                                                                 | 说明与默认值                                        |
| ----------------- | -------------------------------------------------------------------- | --------------------------------------------------- |
| `key`             | `'ctrl' \| 'shift' \| 'alt' \| 'meta' \| 'capsLock' \| 'scrollLock'` | `useKeyModifier` 的修饰键名                         |
| `options.events`  | `string[]`                                                           | `useMagicKeys` 监听的事件，默认 `keydown` + `keyup` |
| `options.passive` | `boolean`                                                            | 默认 `true`；为 `false` 时才可阻止默认行为          |
| `options.target`  | `EventTarget`                                                        | 监听目标，默认 `window`                             |

`useKeyModifier` 返回 `Ref<boolean | null>`（首次按键前为 `null`）；`useMagicKeys` 返回可按属性访问的代理对象（`ctrl_s` / `shift` 等均为 `ComputedRef<boolean>`）；它同时提供 `current`（当前按下的键集合）与 `pressed` 回调形式。

## 使用规范

1. 默认 `passive: true` 无法 `preventDefault()`，要拦截浏览器默认快捷键（如 `Ctrl+S`）必须显式 `passive: false`。
2. 事件监听在 `window` 上，输入框内打字同样会命中，快捷键处理里必须判断 `event.target` 是否为输入态。
3. Mac 上应同时支持 `meta`（Cmd），只判 `ctrl` 会让 Mac 用户体验失效。
4. `useKeyModifier` 初始为 `null` 而不是 `false`，三元判断要考虑空值，否则会误显示提示。
5. 组合键名字母需小写并用下划线连接（`ctrl_shift_s`），大写或连字符不会命中。
6. 组合键状态可能在切窗口时卡在按下，失去焦点时用 `keys.current.clear()` 复位。
7. 快捷键要给出可见提示与禁用态，纯隐式快捷键用户无从发现。
8. SSR 安全：都依赖 `window` 键盘事件，只在客户端生效，不要把状态写进首屏渲染分支。

## 反例

```ts
// 错误：passive 默认 true，阻止不了浏览器保存对话框
const keys = useMagicKeys()

// 错误：不判断输入态，用户输入 "s" 就被当作快捷键
watch(keys.ctrl_s, () => doSave())
```

## 示例

```vue
<script setup lang="ts">
import { onKeyDown, useKeyModifier, useMagicKeys } from '@vueuse/core'
import { watch } from 'vue'

// 单修饰键：按住 Shift 支持多选
const shiftPressed = useKeyModifier('shift')

// 组合键：需要拦截默认行为，故关掉 passive
const keys = useMagicKeys({ passive: false })

// 只读 ref，模板中会自动解包
const { ctrl_s: saveCombo, meta_k: paletteCombo } = keys

onKeyDown(window, (e) => {
  const tag = (e.target as HTMLElement)?.tagName
  const isTyping =
    tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable
  if (isTyping) return // 输入态不劫持

  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault()
    handleSave()
  }
})

watch(paletteCombo, (active) => {
  if (active) openCommandPalette()
})

function handleSave() {
  console.log('保存')
}
function openCommandPalette() {
  console.log('打开命令面板')
}
</script>

<template>
  <p v-if="shiftPressed">已按住 Shift，可多选</p>
</template>
```
