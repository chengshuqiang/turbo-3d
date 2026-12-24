---
skill: vueuse
title: useClipboard
category: Browser 浏览器
names: [useClipboard, useClipboardItems]
summary: 封装剪贴板读写与复制状态反馈，含能力检测与非安全上下文降级
---

# `useClipboard` / `useClipboardItems`

> VueUse（vueuse）· 分类：Browser 浏览器
> 返回目录：[index.md](../index.md)

## 用途

封装 `navigator.clipboard`：`copy(text)` 写入剪贴板、`text` 是响应式的剪贴板内容、`copied` 在复制后短暂为 `true` 用于"已复制"反馈。`useClipboardItems` 处理富内容（`ClipboardItem`，可带 `text/html`），用于复制带格式的片段。

## 何时使用 / 何时不用

- 用：复制邀请码、接口地址、代码片段并给出"已复制"提示。
- 用：需要把富文本同时以 `text/html` 和 `text/plain` 写入剪贴板。
- 用：需要读取用户剪贴板内容做粘贴预处理。
- 不用：只需要把选中文本复制，用原生 `document.execCommand('copy')` 配合选中即可。
- 不用：需要自定义右键菜单或跨标签粘贴同步，浏览器安全策略不支持自由读取。
- 不用：需要下载文件，改用 `useFileDialog` / `useObjectUrl`。

## 签名与返回值

```ts
const { copy, copied, text, isSupported } = useClipboard({ legacy: true })
```

| 参数 / 选项            | 类型               | 说明与默认值                                                     |
| ---------------------- | ------------------ | ---------------------------------------------------------------- |
| `options.source`       | `MaybeRef<string>` | 需要同步跟随的源，传入后 `text` 即为该源的副本                   |
| `options.legacy`       | `boolean`          | 默认 `false`；为 `true` 时用隐藏 `textarea` + `execCommand` 兜底 |
| `options.copiedDuring` | `number`           | 默认 1500 毫秒；`copied` 保持 `true` 的时长                      |
| `useClipboardItems`    | —                  | `copy(items: ClipboardItem[])`，其余返回值同名                   |

返回 `copy`（`(text) => Promise<void>`）、`copied`（`Ref<boolean>`）、`text`（`Ref<string>`）、`isSupported`（`Ref<boolean>`）。`useClipboardItems` 额外有 `items`，部分浏览器不支持写富文本时 `isSupported` 为 `false`。

## 使用规范

1. 先读 `isSupported`：非安全上下文（http）或旧浏览器不支持时按钮点了没反应，必须降级为"请手动复制"。
2. `copy()` 返回 Promise，权限被拒会 reject，必须 `catch`，否则控制台报未处理拒绝。
3. `legacy: true` 会临时插入 `textarea` 并夺焦，在 iframe、弹窗内可能失效，仍要保留失败分支。
4. 复制必须在用户手势（点击）同步链路内触发，`await` 之后再复制可能被判定为非用户行为。
5. `text` 是剪贴板内容快照，不是"随时读取系统剪贴板"；读取需要用户授权且部分浏览器不支持。
6. SSR 安全：`isSupported` 在服务端为 `false`，不要在服务端据此显示/隐藏按钮导致水合不一致。
7. `copied` 到期自动复位由内部定时器完成，组件外调用需自行清理。
8. 复制敏感内容前加确认，避免把 token 无意写入系统剪贴板。

## 反例

```ts
// 错误：不判断支持性，http 环境下点击无任何反馈
const { copy } = useClipboard()
await copy('abc')

// 错误：先 await 其他逻辑再复制，可能被浏览器判定非用户手势
async function onShare() {
  const res = await api.createLink()
  await copy(res.url) // 可能被拒
}
```

## 示例

```vue
<script setup lang="ts">
import { useClipboard } from '@vueuse/core'

// legacy 兜底覆盖更多环境
const { copy, copied, isSupported } = useClipboard({ legacy: true, copiedDuring: 2000 })

async function handleCopy(link: string) {
  if (!isSupported.value) {
    alert('当前浏览器不支持自动复制，请手动选中复制')
    return
  }
  try {
    await copy(link) // 在点击回调内同步调用
  } catch {
    alert('复制失败，请检查浏览器权限')
  }
}
</script>

<template>
  <button :disabled="!isSupported" @click="handleCopy('https://example.com/invite')">
    {{ copied ? '已复制' : '复制链接' }}
  </button>
</template>
```
