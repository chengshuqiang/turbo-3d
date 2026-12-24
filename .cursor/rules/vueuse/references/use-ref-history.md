---
skill: vueuse
title: useRefHistory
category: State 状态
names: [useRefHistory, useDebouncedRefHistory, useThrottledRefHistory, useManualRefHistory]
summary: 为响应式状态记录变更历史，提供撤销、重做与手动打点提交能力
---

# `useRefHistory` / `useDebouncedRefHistory` / `useThrottledRefHistory` / `useManualRefHistory`

> VueUse（vueuse）· 分类：State 状态
> 返回目录：[index.md](../index.md)

## 用途

自动记录一个 ref 的每次变更（含快照），返回 `history`、`undo()`、`redo()`、`canUndo` / `canRedo`。用于编辑器撤销重做、画布操作回退、表单多步编辑。`Debounced` / `Throttled` 变体按时间窗口合并记录（避免每个字符一条历史），`Manual` 变体只在 `commit()` 时打点。

## 何时使用 / 何时不用

- 用：需要撤销/重做按钮与快捷键（Ctrl+Z / Ctrl+Shift+Z）。
- 用：画布、拖拽布局需要回退到上一步。
- 用：输入频繁的编辑器，用 debounce 变体避免历史爆炸。
- 不用：只需要展示"上一次的值"，用一个额外 ref 即可。
- 不用：需要持久化与协同编辑（多端合并），改用 CRDT/OT 方案。
- 不用：状态是超大对象或二进制，快照会占满内存，应记录操作指令而非全量状态。

## 签名与返回值

```ts
const { history, undo, redo, canUndo, canRedo, commit, clear } = useRefHistory(source, options?)
const manual = useManualRefHistory(source) // 仅在 commit() 时记录
```

| 参数 / 选项        | 类型                        | 说明与默认值                                              |
| ------------------ | --------------------------- | --------------------------------------------------------- |
| `source`           | `Ref<T>`                    | 被追踪的状态，必须是 ref                                  |
| `options.capacity` | `number`                    | 历史条数上限，默认 `100`                                  |
| `options.deep`     | `boolean`                   | 是否深拷贝快照，默认 `false`；对象建议开或配 `dump/parse` |
| `options.clone`    | `boolean \| (v) => T`       | 是否克隆快照，默认 `false`                                |
| `options.flush`    | `'pre' \| 'post' \| 'sync'` | 记录时机，默认 `'pre'`                                    |

返回 `history`（`Ref<{ snapshot, timestamp }[]>`）、`undo()` / `redo()` / `clear()` / `commit()`（Manual 变体必需）与 `canUndo` / `canRedo` / `isTracking`。

## 使用规范

1. `deep: false` 时同一对象的引用被反复修改只会记录一份快照，撤销拿不到正确值，对象状态必须开 `deep` 或用 `dump/parse`。
2. `capacity` 默认 100，大对象 100 份快照非常吃内存，务必调小或改记录操作指令。
3. `useManualRefHistory` 不会自动记录，忘记 `commit()` 就永远无法撤销。
4. `undo()` 会修改源 ref，如果源与表单双向绑定，撤销后要同步校验与脏标记。
5. 用键盘快捷键撤销时必须跳过输入框，否则会劫持浏览器原生撤销。
6. debounce/throttle 变体会丢弃中间状态，用户"逐字撤销"体验会变粗，需结合产品语义选择。
7. SSR 安全：历史只在客户端有意义，服务端渲染不要序列化 `history` 到 HTML。
8. 历史会随组件销毁一起消失，需要跨路由保留时把 ref 提到 store 或持久化层。

## 反例

```ts
// 错误：对象状态未开 deep，改属性后撤销回到的是同一个引用
const form = ref({ name: '' })
const { undo } = useRefHistory(form) // 缺少 deep: true
form.value.name = 'a'

// 错误：Manual 变体忘记 commit，canUndo 永远 false
const { undo } = useManualRefHistory(state)
state.value = 2 // 未 commit()
```

## 示例

```vue
<script setup lang="ts">
import { useDebouncedRefHistory, useEventListener } from '@vueuse/core'
import { ref } from 'vue'

// 富文本/画布状态：对象需要 deep 克隆，控制容量
const content = ref({ title: '', blocks: [] as string[] })

const { undo, redo, canUndo, canRedo, history, clear } = useDebouncedRefHistory(content, {
  deep: true,
  clone: true,
  capacity: 30,
  debounce: 500, // 连续输入合并为一条历史
})

// 快捷键撤销/重做，输入框内不劫持
useEventListener(window, 'keydown', (e: KeyboardEvent) => {
  const el = e.target as HTMLElement
  if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable) return
  if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z') return
  e.preventDefault()
  e.shiftKey ? redo() : undo()
})
</script>

<template>
  <div class="toolbar">
    <button :disabled="!canUndo" @click="undo()">撤销</button>
    <button :disabled="!canRedo" @click="redo()">重做</button>
    <span>历史 {{ history.length }} 条</span>
    <button @click="clear()">清空历史</button>
  </div>
</template>
```
