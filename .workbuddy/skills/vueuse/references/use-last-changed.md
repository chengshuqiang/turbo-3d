---
skill: vueuse
title: useLastChanged
category: State 状态
names: [useLastChanged]
summary: 记录源状态最后一次变更的时间戳，用于展示更新时间或做节流判断
---

# `useLastChanged`

> VueUse（vueuse）· 分类：State 状态
> 返回目录：[index.md](../index.md)

## 用途

监听一个源（ref 或 getter），每次值变化时把当前时间戳写入返回的 ref。用于"最后更新时间""最近一次操作时间"展示，或据此判断是否需要重新拉取数据（距离上次变更超过 N 分钟）。

## 何时使用 / 何时不用

- 用：表单/筛选项变更后展示"上次修改：3 分钟前"。
- 用：据时间差决定是否重新请求（超过 5 分钟才刷新）。
- 用：埋点记录用户最后一次有效操作时间。
- 不用：需要业务触发动作，直接用 `watch`，别绕一圈读时间戳。
- 不用：需要撤销重做历史，用 `useRefHistory`。
- 不用：需要相对时间文案，配合 `useTimeAgo` 展示即可，但它只负责时间戳。

## 签名与返回值

```ts
const lastChanged = useLastChanged(source, options?)
```

| 参数 / 选项            | 类型                  | 说明与默认值                             |
| ---------------------- | --------------------- | ---------------------------------------- |
| `source`               | `WatchSource`         | 被监听的源（ref、getter、reactive 属性） |
| `options.initialValue` | `number \| null`      | 初始时间戳，默认 `null`（表示还没变过）  |
| 返回类型               | `Ref<number \| null>` | 毫秒级时间戳，可直接喂给 `useDateFormat` |

返回可写 `Ref<number | null>`，只读使用即可；随组件卸载自动停止监听。

## 使用规范

1. 初值为 `null`，展示前必须判空，否则会渲染成 1970 年。
2. 服务端时间戳与客户端时间混用会导致"未来时间"，统一取一个来源（通常 `Date.now()`）。
3. 变更时间戳只反映"值变了"，同一值重复赋值不会更新，需要"每次操作都记录"时请用独立 ref。
4. 深对象只有整体替换才触发，改嵌套字段需源为深响应或在 `source` 里显式取字段。
5. 不要用它替代 `watch` 执行业务逻辑：它只给时间戳，不做回调。
6. SSR 安全：服务端渲染会得到服务端时间，与水合时客户端时间不一致，首屏建议渲染占位或 ISO 时间。
7. 时间戳精度是毫秒，做节流判断时注意 `Date.now()` 同毫秒内的多次变更是同一值。
8. 与 `useTimeAgo` 组合时把它包成 `computed` 传入，`useTimeAgo` 会自行按 `interval` 刷新文案。

## 反例

```ts
// 错误：直接展示未判空的时间戳
const lastChanged = useLastChanged(filter)
const text = new Date(lastChanged.value).toLocaleString() // null 时是 1970 年

// 错误：想用它在变化时发请求，它不会触发任何副作用
useLastChanged(keyword) // 需要发请求请用 watch(watchDebounced)
```

## 示例

```vue
<script setup lang="ts">
import { useLastChanged, useTimeAgo } from '@vueuse/core'
import { computed, reactive } from 'vue'

const filters = reactive({ keyword: '', status: '', page: 1 })

// 监听整体筛选条件（reactive 对象需 getter 才能追踪整体）
const lastChanged = useLastChanged(() => ({ ...filters }), {
  initialValue: null,
})

// 判空后交给相对时间组件
const changedText = useTimeAgo(computed(() => lastChanged.value ?? Date.now()))
const hasChanged = computed(() => lastChanged.value !== null)

// 决定是否需要重新拉取：超过 5 分钟才刷新
function shouldRefetch() {
  if (!lastChanged.value) return true
  return Date.now() - lastChanged.value > 5 * 60 * 1000
}
</script>

<template>
  <p v-if="hasChanged">筛选条件更新于 {{ changedText }}</p>
  <p v-else>尚未修改筛选条件</p>
</template>
```
