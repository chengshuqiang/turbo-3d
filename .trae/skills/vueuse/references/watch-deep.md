---
skill: vueuse
title: watchDeep
category: Watch 监听
names: [watchDeep, watchImmediate, watchOnce]
summary: 用语义化写法替代 watch 的 deep、immediate 与只触发一次的选项
---

# `watchDeep` / `watchImmediate` / `watchOnce`

> VueUse（vueuse）· 分类：Watch 监听
> 返回目录：[index.md](../index.md)

## 用途

三个薄封装，把常见的 `watch` 选项变成可读的函数名：`watchDeep` 必开 `deep`（监听对象内部变化），`watchImmediate` 必开 `immediate`（建立即执行一次），`watchOnce` 只触发一次后自动停止。用于替代满屏的 `{ deep: true }` / `{ immediate: true }` 字面量，降低"选项写漏"的出错率。

## 何时使用 / 何时不用

- 用：需要监听嵌套对象字段变化（表单、配置）。
- 用：初始化时需要立刻执行一次回调（首屏请求）。
- 用：只需要第一次满足条件的通知（首次进入视口、首次加载完成）。
- 不用：需要控制 `flush` 时机等精细选项，直接用原生 `watch` 更清楚。
- 不用：需要防抖/节流，用 `watchDebounced` / `watchThrottled`。
- 不用：需要暂停与手动触发，用 `watchPausable` / `watchTriggerable`。

## 签名与返回值

```ts
const stop = watchDeep(source, cb)
const stop2 = watchImmediate(source, cb)
const stop3 = watchOnce(source, cb)
```

| 参数 / 选项 | 类型                           | 说明与默认值                                       |
| ----------- | ------------------------------ | -------------------------------------------------- |
| `source`    | `WatchSource \| WatchSource[]` | 同 `watch` 的源                                    |
| `cb`        | `(value, oldValue) => void`    | 回调，`watchOnce` 只收到首次的值                   |
| `options`   | `WatchOptions`                 | 其余选项透传，但 `deep` / `immediate` 由函数名决定 |
| 返回        | `() => void`                   | `stop` 函数                                        |

三者返回值都可用于停止监听；在组件或 `effectScope` 内会自动停止。

## 使用规范

1. `watchDeep` 会递归遍历对象建立依赖，大对象（上千字段）开销明显，能监听具体字段就不要整体深监听。
2. 深监听对 `Map` / `Set` 的变更追踪不完整，变化感知可能延迟到整体替换时才触发。
3. `watchImmediate` 首次执行时 `oldValue` 为 `undefined`，回调里不要假设有旧值做比较。
4. `watchOnce` 触发后自动停止，若首次触发时数据还没准备好，就再也不会执行了，务必确认触发条件。
5. `watchOnce` 的内部 `stop` 在回调执行后立即生效，回调里再改源不会再次触发。
6. 组件外调用时必须自己保存并调用 `stop`，否则监听常驻。
7. SSR 安全：`watchImmediate` 会在服务端 `setup` 阶段执行一次，涉及浏览器 API 的回调要加环境判断。
8. 需要同时 `deep` 与 `immediate` 时直接写原生 `watch(src, cb, { deep: true, immediate: true })`，别叠加两个封装。

## 反例

```ts
// 错误：watchOnce 首次触发时数据还没到，之后永远不会执行
watchOnce(list, () => {
  firstItem.value = list.value[0]
})

// 错误：对超大配置对象深监听，每次任意字段改动都全量遍历
watchDeep(hugeConfig, syncToServer)
```

## 示例

```ts
import { watchDeep, watchImmediate, watchOnce } from '@vueuse/core'
import { reactive, ref } from 'vue'

// 表单嵌套对象：任意字段变化都要标记为"脏"
const form = reactive({ user: { name: '', tags: [] as string[] } })
watchDeep(form, () => {
  dirty.value = true
})

// 首屏立即拉一次，之后随筛选变化
const status = ref('')
watchImmediate(status, (v) => loadList(v))

// 首次加载到数据后做一次性初始化（确认触发条件一定能满足）
const list = ref<Item[]>([])
watchOnce(
  () => list.value.length > 0,
  () => {
    initVirtualScroll()
  }, // 只做一次
)
```

```vue
<script setup lang="ts">
import { watchDeep, watchImmediate } from '@vueuse/core'
import { reactive, ref } from 'vue'

const form = reactive({ profile: { nickname: '', bio: '' } })
const draftSaved = ref(false)

// 任意嵌套字段变化都自动保存草稿
watchDeep(form, () => {
  draftSaved.value = false
})

// 挂载即按当前筛选加载
const filter = ref('all')
watchImmediate(filter, (v) => loadList(v))
</script>
```
