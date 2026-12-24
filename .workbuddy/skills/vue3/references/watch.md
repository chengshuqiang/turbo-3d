---
skill: vue3
title: watch
category: 响应式：核心
names: [watch]
summary: 显式侦听指定响应式源，拿到新旧值并控制触发时机
---

# `watch`

> 返回目录：[index.md](../index.md)

## 用途

侦听一个或多个明确指定的响应式源，在变化时执行回调并获得新值与旧值。
属于响应式核心 API 中的侦听器，适合需要旧值对比、惰性执行或精确控制时机的异步逻辑。

## 何时使用 / 何时不用

- 用：变化时发请求，并根据新旧值判断是否真需要请求。
- 用：需要 `immediate: true` 让首次加载与后续变化共用同一段逻辑。
- 用：监听 `props`、路由参数等外部输入并做副作用。
- 不用：依赖多且都在同步代码里读取，用 `watchEffect`。
- 不用：只是派生数据，用 `computed`，不要在 `watch` 里手工同步状态。

## 签名与返回值

```ts
watch(source, callback, options?): WatchHandle
```

`source` 可为 ref、getter、reactive 对象或它们的数组；返回句柄可 `stop()` 提前停止。

| 参数 / 选项 | 类型                                   | 说明与默认值                                                |
| ----------- | -------------------------------------- | ----------------------------------------------------------- |
| `source`    | `Ref \| () => T \| object \| Array`    | 传 getter 才能精确控制依赖                                  |
| `callback`  | `(value, oldValue, onCleanup) => void` | 第三个参数注册清理函数                                      |
| `immediate` | `boolean`                              | 是否立即执行一次，默认 `false`                              |
| `deep`      | `boolean`                              | 是否深层监听，默认 `false`；监听 `reactive` 时隐式为 `true` |
| `flush`     | `'pre' \| 'post' \| 'sync'`            | 回调时机，默认 `'pre'`                                      |

## 使用规范

1. 监听对象属性写 getter `() => obj.a`，直接传 `obj` 会变深层监听且拿不到精确旧值。
2. 监听 `reactive` 对象时新旧值相同（同一引用），需要旧值时自行拷贝快照。
3. 异步回调必须做竞态控制（递增序号或 `AbortController`），否则快速切换会显示旧数据。
4. 用 `onCleanup` 清理上一次请求与定时器，组件卸载时也会调用。
5. 组件内创建的侦听器随卸载停止，`setup` 之外创建的要手动 `stop()`。
6. `deep: true` 遍历大对象开销显著，能监听具体字段就不要开深层监听。

## 反例

```ts
// 错误：监听整个 reactive 对象，新旧值是同一引用，比较永远相等
watch(state, (val, oldVal) => {
  if (val.id !== oldVal.id) sync()
})
// 错误：异步回调无竞态控制，快速切换后显示旧结果
watch(
  () => props.id,
  async (id) => {
    list.value = await fetchList(id)
  },
)
```

## 示例

```ts
import { ref, watch } from 'vue'

const props = defineProps<{ id: string }>()
const list = ref<Item[]>([])
const loading = ref(false)
let seq = 0

watch(
  () => props.id, // getter 源，精确依赖单个字段
  async (id, oldId, onCleanup) => {
    if (!id || id === oldId) return
    const current = ++seq // 竞态序号
    const ac = new AbortController()
    onCleanup(() => ac.abort()) // 下次触发或卸载时取消

    loading.value = true
    try {
      const data = await fetchList(id, ac.signal)
      if (current === seq) list.value = data // 丢弃过期响应
    } finally {
      if (current === seq) loading.value = false
    }
  },
  { immediate: true },
)
```
