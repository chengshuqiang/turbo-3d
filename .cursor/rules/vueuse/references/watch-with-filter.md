---
skill: vueuse
title: watchWithFilter
category: Watch 监听
names: [watchWithFilter, watchArray, watchAtMost]
summary: 给 watch 加自定义过滤函数，监听数组增删明细，或限制总触发次数
---

# `watchWithFilter` / `watchArray` / `watchAtMost`

> VueUse（vueuse）· 分类：Watch 监听
> 返回目录：[index.md](../index.md)

## 用途

`watchWithFilter` 允许传入任意"过滤器"决定回调何时执行（内置了 `pausableFilter`、`debounceFilter`、`throttleFilter`）；`watchArray` 在回调里额外给出 `added` 与 `removed` 两个数组，直接拿到增删明细；`watchAtMost` 限制总触发次数并在达到上限后自动停止。

## 何时使用 / 何时不用

- 用：需要按自定义条件决定是否执行（如只在某个开关打开时响应）。
- 用：需要知道数组里新增/删除了哪些元素（标签、多选、购物车）。
- 用：只需响应最初 N 次变化（引导流程、首次同步）。
- 不用：只需要防抖/节流，直接用 `watchDebounced` / `watchThrottled` 更清楚。
- 不用：需要暂停恢复，用 `watchPausable`。
- 不用：需要在数组变化时做完整 diff，`watchArray` 只给一级增删，深层变化需自行比较。

## 签名与返回值

```ts
const { stop } = watchWithFilter(source, cb, { eventFilter })
const { stop, count } = watchArray(source, (next, prev, added, removed) => {})
const { stop, count } = watchAtMost(source, cb, { count: 3 })
```

| 参数 / 选项           | 类型                           | 说明与默认值                             |
| --------------------- | ------------------------------ | ---------------------------------------- |
| `options.eventFilter` | `(invoke: () => void) => void` | 决定何时执行回调的过滤器函数             |
| `watchArray` 回调参数 | `(next, prev, added, removed)` | `added` / `removed` 为本次增删的元素数组 |
| `options.count`       | `number`                       | `watchAtMost` 的最大触发次数             |

均返回 `stop`；`watchArray` / `watchAtMost` 还返回 `count`（已触发次数）。范围内自动停止。

## 使用规范

1. `watchArray` 只能识别一级增删，元素内部属性变化不会出现在 `added` / `removed` 中，需要 `deep` 并自行比较。
2. `watchArray` 的 `added` / `removed` 按引用比较，整体替换数组时会把全部旧元素视为 removed、全部新元素视为 added。
3. `watchAtMost` 达到次数后永久停止，不能用于关键的数据同步（漏一次就再也不同步了）。
4. `watchWithFilter` 的过滤器必须调用 `invoke()` 才会执行回调，写成不调用等于永久静默。
5. 不要在过滤器里做重活，它在每次源变化时都会执行。
6. 自定义过滤器若自带定时器（如防抖），要在作用域销毁时清理，否则残留。
7. SSR 安全：这些封装都建筑在 `watch` 上，服务端 `setup` 期间同样会建立依赖，涉及浏览器 API 的回调要判断环境。
8. 组件外调用返回的 `stop` 必须手动执行，尤其是 `watchAtMost` 没达到上限时不会自动停。

## 反例

```ts
// 错误：过滤器忘记调用 invoke，回调永远不执行
watchWithFilter(source, cb, {
  eventFilter: () => {
    /* 忘了 invoke() */
  },
})

// 错误：用 watchAtMost 做数据同步，超过次数后彻底不再同步
watchAtMost(source, syncToServer, { count: 5 })
```

## 示例

```ts
import { pausableFilter, watchArray, watchAtMost, watchWithFilter } from '@vueuse/core'
import { computed, ref } from 'vue'

// 多选标签：直接拿到本次新增与移除
const tags = ref<string[]>(['vue'])
watchArray(tags, (next, prev, added, removed) => {
  console.log('当前', next, '新增', added, '移除', removed)
})

// 只在"编辑模式"下响应表单变化
const editing = ref(false)
const form = ref({ title: '' })
watchWithFilter(
  form,
  (v) => {
    autosave(v)
  },
  {
    eventFilter: (invoke) => {
      if (editing.value) invoke()
    },
  },
)

// 内置可暂停过滤器：需要时统一 pause/resume
const filter = pausableFilter()
watchWithFilter(
  form,
  (v) => {
    validate(v)
  },
  { eventFilter: filter },
)

// 引导流程：只响应前 3 次变化
const step = ref(0)
const { count } = watchAtMost(
  step,
  (v) => {
    trackStep(v)
  },
  { count: 3 },
)
```

```vue
<script setup lang="ts">
const tags = ref<string[]>([])
watchArray(tags, (_next, _prev, added, removed) => {
  if (added.length) toast(`已添加 ${added.length} 项`)
  if (removed.length) toast(`已移除 ${removed.length} 项`)
})
</script>
```
