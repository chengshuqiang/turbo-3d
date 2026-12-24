---
skill: vueuse
title: watchPausable
category: Watch 监听
names: [watchPausable, watchTriggerable]
summary: 可临时暂停与恢复的 watch，以及可手动触发一次回调的 watch
---

# `watchPausable` / `watchTriggerable`

> VueUse（vueuse）· 分类：Watch 监听
> 返回目录：[index.md](../index.md)

## 用途

`watchPausable` 在 `watch` 基础上返回 `pause()` / `resume()` / `isActive`，用于"同步过程中不被自己的写入打扰"（如双向绑定回写、批量导入时暂停校验）；`watchTriggerable` 额外提供 `trigger()` 手动执行回调，用于复用同一段逻辑处理"值变化"与"按钮点击"。

## 何时使用 / 何时不用

- 用：程序化批量赋值时暂停监听，赋值完再恢复并手动同步一次。
- 用：拖拽过程中暂停校验，拖拽结束再校验。
- 用：同一段处理逻辑既要响应变化，也要支持手动刷新。
- 不用：只需要忽略自身写入，用 `ignorableWatch` 更精确。
- 不用：需要选择在哪个时机触发，用 `watchWithFilter`。
- 不用：只是想在初始化时跑一次，`watchImmediate` 就够了。

## 签名与返回值

```ts
const { pause, resume, stop, isActive } = watchPausable(source, cb, options?)
const { trigger, ...rest } = watchTriggerable(source, cb, options?)
```

| 参数 / 选项 | 类型                           | 说明与默认值                        |
| ----------- | ------------------------------ | ----------------------------------- |
| `source`    | `WatchSource \| WatchSource[]` | 同 `watch` 的源                     |
| `cb`        | `(value, oldValue) => void`    | 回调，暂停期间不会执行              |
| `trigger()` | `() => void`                   | `watchTriggerable` 手动执行一次回调 |
| `options`   | `WatchOptions`                 | 与原生 `watch` 一致                 |

`watchPausable` 返回 `pause` / `resume` / `stop` / `isActive`；`watchTriggerable` 返回 `trigger` 与 `stop` 等。范围内自动停止，组件外需手动 `stop()`。

## 使用规范

1. 暂停期间的变化**不会补发**：恢复后不会自动执行一次回调，需要手动同步当前值。
2. `pause()` 是计数无关的幂等操作，重复调用不会叠加，恢复一次即生效。
3. 批量赋值时用 `pause()` → 赋值 → `resume()` → 手动执行同步逻辑，避免中间态触发多次请求。
4. `watchTriggerable` 的 `trigger()` 使用当前值立刻执行，不改变源，也不会触发额外的 `watch`。
5. 在 `trigger()` 内部再改源会再次触发 watch（未暂停时），注意递归。
6. 组件卸载时自动 `stop`，但若在 `onBeforeUnmount` 之后还调用 `resume()` 会报错或无效。
7. SSR 安全：两者都在 `setup` 阶段建立；暂停状态是运行时的，不要序列化到服务端渲染。
8. 需要"忽略自己写入"时优先 `ignorableWatch`，用暂停/恢复手写容易漏掉恢复路径。

## 反例

```ts
// 错误：暂停后忘记恢复，后续所有变化都不再响应
watchPausable(source, sync).pause()

// 错误：以为恢复后会补发暂停期间的变化
pause()
list.value = bigData
resume() // 回调并未执行，需手动同步
```

## 示例

```ts
import { watchPausable, watchTriggerable } from '@vueuse/core'
import { ref } from 'vue'

const formData = ref<Item>({ id: 0, name: '' })
const dirty = ref(false)

// 批量导入时暂停校验，导入结束后统一校验一次
const { pause, resume, isActive } = watchPausable(formData, (v) => validate(v), { deep: true })

function importData(data: Item) {
  pause()
  formData.value = data // 一次性赋值，避免中间态反复校验
  resume()
  validate(formData.value) // 手动补一次
}

// 同一段逻辑既响应变化也支持手动刷新
const { trigger } = watchTriggerable(formData, (v) => reloadPreview(v))
```

```vue
<script setup lang="ts">
const { pause, resume, isActive } = watchPausable(formData, (v) => validate(v))

// 拖拽期间暂停校验，结束后恢复
function onDragStart() {
  pause()
}
function onDragEnd() {
  resume()
  validate(formData.value) // 恢复后主动同步
}
</script>

<template>
  <p>校验{{ isActive ? '已开启' : '已暂停' }}</p>
  <button @click="trigger()">刷新预览</button>
</template>
```
