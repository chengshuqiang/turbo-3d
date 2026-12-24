---
skill: vueuse
title: ignorableWatch
category: Reactivity 响应式
names: [ignorableWatch, toReactive, useVModel, useVModels]
summary: 可忽略自身写入的 watch，配套把 ref 转 reactive 与代理 v-model 的辅助函数
---

# `ignorableWatch` / `toReactive` / `useVModel` / `useVModels`

> VueUse（vueuse）· 分类：Reactivity 响应式
> 返回目录：[index.md](../index.md)

## 用途

`ignorableWatch` 提供 `ignoreUpdates(fn)`：在 `fn` 内引起的源变化不触发回调（也提供 `ignorePrevAsyncUpdates` 处理异步回写），用于解决"监听 A 又写 A"造成的循环与抖动。`toReactive` 把 ref 包成 reactive 对象，`useVModel` / `useVModels` 在非 `defineModel` 场景代理 `v-model`。

## 何时使用 / 何时不用

- 用：监听对象后又把格式化结果写回同一个对象（避免无限触发）。
- 用：程序化批量赋值时不希望触发同步回调。
- 用：需要把 ref 当对象用（`obj.value.x` 简化为 `obj.x`）。
- 用：需要在 Vue 3.4 及以下或选项式 API 中代理 `v-model`。
- 不用：Vue 3.4+ 的 SFC 中实现 `v-model`，直接用 `defineModel()`。
- 不用：只需要暂停/恢复监听，用 `watchPausable`。
- 不用：需要按条件过滤触发，用 `watchWithFilter`。

## 签名与返回值

```ts
const { ignoreUpdates, ignorePrevAsyncUpdates, stop } = ignorableWatch(source, cb, options?)
const obj = toReactive(ref)
const model = useVModel(props, 'modelValue', emit, { passive: true })
```

| 参数 / 选项                | 类型                       | 说明与默认值                              |
| -------------------------- | -------------------------- | ----------------------------------------- |
| `ignoreUpdates(fn)`        | `(fn: () => void) => void` | 执行 `fn`，其中引起的源变化不触发回调     |
| `ignorePrevAsyncUpdates()` | `() => void`               | 忽略上一次异步操作引起的更新              |
| `toReactive(source)`       | `Ref<T>`                   | 返回 reactive 代理，读取即 `source.value` |
| `useVModel` 的 `passive`   | `boolean \| 'deep'`        | 是否用内部副本 + watch 同步，默认 `false` |
| `useVModel` 的 `deep`      | `boolean`                  | 对象型 v-model 是否深比较，默认 `false`   |

`ignorableWatch` 返回 `{ ignoreUpdates, ignorePrevAsyncUpdates, stop, ...watch 控制项 }`；`toReactive` 返回 `reactive` 对象；`useVModel` / `useVModels` 返回可写 ref（或 ref 集合）。

## 使用规范

1. `ignoreUpdates` 只对**同步**执行期间的变更生效，`fn` 里的 `await` 之后的写入仍会触发，异步回写要用 `ignorePrevAsyncUpdates`。
2. `ignoreUpdates` 的忽略是"整段执行窗口"，窗口内其他来源的变化也会被一并忽略，注意副作用范围。
3. `toReactive` 返回的是代理，`obj` 与 `obj.value` 不能混用；需要取原始 ref 时保留原引用。
4. `toReactive` 只包装一层，深层仍是原引用，`watch(obj)` 需配 `deep`。
5. `useVModel` 的 `passive: true` 维护内部副本，父子可能短暂不同步；`deep: true` 对大对象有性能代价。
6. `useVModels` 一次代理多个属性，解构时注意每一项都是 ref，模板里会自动解包。
7. SSR 安全：这些都是纯响应式工具，无浏览器依赖；但 `useVModel` 在服务端与客户端初始值必须一致。
8. 项目已统一用 `defineModel` 时不要再混用 `useVModel`，两套语义会造成双向同步竞争。

## 反例

```ts
// 错误：监听又写回同一个源，无限触发
watch(form, (v) => {
  form.value = normalize(v)
})

// 错误：ignoreUpdates 里 await 之后再写，仍然触发回调
ignoreUpdates(async () => {
  const data = await api.load()
  form.value = data // 已越过忽略窗口
})
```

## 示例

```vue
<script setup lang="ts">
import { ignorableWatch, toReactive } from '@vueuse/core'
import { ref } from 'vue'

type Form = { amount: number | string; currency: string }
const form = ref<Form>({ amount: '', currency: 'CNY' })

// 统一格式化后再写回，用 ignoreUpdates 避免自我触发循环
const { ignoreUpdates } = ignorableWatch(
  form,
  (v) => {
    const fixed = Number(v.amount)
    if (!Number.isFinite(fixed)) return
    ignoreUpdates(() => {
      form.value = { ...v, amount: fixed }
    })
  },
  { deep: true },
)

// ref 当对象用，模板里可直接 obj.currency
const formObj = toReactive(form)
</script>

<template>
  <input v-model.number="form.amount" />
  <select v-model="form.currency">
    <option value="CNY">人民币</option>
    <option value="USD">美元</option>
  </select>
  <p>{{ formObj.currency }}</p>
</template>
```
