---
skill: vueuse
title: onClickOutside
category: Elements 元素
names: [onClickOutside, onKeyStroke, onLongPress]
summary: 点击弹层外部时关闭、监听任意按键与长按手势，均在卸载时自动解绑
---

# `onClickOutside` / `onKeyStroke` / `onLongPress`

> VueUse（vueuse）· 分类：Elements 元素
> 返回目录：[index.md](../index.md)

## 用途

`onClickOutside` 在点击目标元素之外时触发回调（下拉菜单、气泡、侧边抽屉关闭）；`onKeyStroke` 监听指定按键（快捷键、快捷键提示）；`onLongPress` 识别长按（移动端菜单、连续操作）。三者都自带监听与解绑，返回 `stop` 可手动取消。

## 何时使用 / 何时不用

- 用：下拉菜单、气泡卡片、弹出选择器点击外部关闭。
- 用：需要全局按键响应（Esc 关闭、方向键切换）。
- 用：移动端长按唤出操作菜单。
- 不用：只需要点击自身触发，模板 `@click` 足够。
- 不用：需要组合键（Ctrl+S），用 `useMagicKeys`。
- 不用：弹窗需要焦点陷阱与遮罩，用 `useFocusTrap` + 遮罩层点击更可控。

## 签名与返回值

```ts
const stop = onClickOutside(target, (e) => close(), options?)
const stop2 = onKeyStroke('Escape', (e) => close(), options?)
const stop3 = onLongPress(target, (e) => showMenu(), options?)
```

| 参数 / 选项         | 类型                                   | 说明与默认值                                                    |
| ------------------- | -------------------------------------- | --------------------------------------------------------------- |
| `target`            | `MaybeElementRef \| MaybeElementRef[]` | 视为"内部"的元素，点击其外触发                                  |
| `options.ignore`    | `MaybeElementRef[]`                    | 额外视为内部的元素（如 Teleport 的弹层）                        |
| `options.capture`   | `boolean`                              | 是否捕获阶段监听，默认 `true`                                   |
| `options.eventName` | `string`                               | `onKeyStroke` 的事件名，默认 `'keydown'`；`dedupe` 默认 `false` |
| `options.delay`     | `number`                               | `onLongPress` 长按判定时长，默认 `500` 毫秒                     |

均返回 `stop()`；监听在组件卸载时自动解除。

## 使用规范

1. 弹层用 `Teleport` 渲染到 `body` 时，必须把弹层元素放进 `ignore`，否则点弹层内部就被判为"外部"而关闭。
2. `onClickOutside` 默认在捕获阶段监听，某些第三方组件会 `stopPropagation`，需要用 `capture` 显式控制。
3. 用 `v-if` 控制弹层时，元素挂载瞬间的同一次点击事件可能被立即判定为外部，需要 `nextTick` 后再启用或忽略首次。
4. `onKeyStroke` 的回调在按键按住时会重复触发（`keydown` 自动重复），需要只响应一次就设 `dedupe: true` 或自己判 `e.repeat`。
5. 全局按键监听必须跳过输入态（`INPUT` / `TEXTAREA` / `contenteditable`），否则会劫持用户输入。
6. `onLongPress` 在鼠标与触屏上都会触发，需要区分时读 `pointerType`；长按后通常还要抑制随后的 `click`。
7. SSR 安全：三者都依赖 `document` 事件，只在客户端生效，`setup` 顶层调用不会报错但不会工作。
8. 移动端"点击外部"不一定触发（触摸滚动不产生 click），抽屉类交互建议加遮罩层显式处理。

## 反例

```ts
// 错误：弹层 Teleport 到 body，点弹层内部也会被当成外部关闭
onClickOutside(triggerEl, () => {
  open.value = false
})

// 错误：全局 Esc 监听不跳过输入框，用户按 Esc 取消输入时弹层也被关
onKeyStroke('Escape', () => {
  open.value = false
})
```

## 示例

```vue
<script setup lang="ts">
import { onClickOutside, onKeyStroke } from '@vueuse/core'
import { nextTick, ref, useTemplateRef } from 'vue'

const open = ref(false)
const triggerEl = useTemplateRef<HTMLButtonElement>('trigger')
const panelEl = useTemplateRef<HTMLDivElement>('panel')
const enabled = ref(false)

// ignore 把 Teleport 出去的弹层也算作内部
onClickOutside(
  [triggerEl, panelEl],
  () => {
    open.value = false
  },
  { ignore: [panelEl] },
)

// Esc 关闭，跳过输入态
onKeyStroke(
  'Escape',
  (e) => {
    const el = e.target as HTMLElement
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable) return
    open.value = false
  },
  { dedupe: true },
)

async function toggle() {
  open.value = !open.value
  if (open.value) {
    await nextTick() // 等弹层渲染完成再启用外部点击判定
    enabled.value = true
  }
}
</script>

<template>
  <button ref="trigger" @click="toggle">筛选</button>
  <Teleport to="body">
    <div v-if="open" ref="panel" class="panel">筛选面板</div>
  </Teleport>
</template>
```
