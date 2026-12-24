---
skill: vueuse
title: reactiveOmit
category: Reactivity 响应式
names: [reactiveOmit, reactivePick]
summary: 按 key 从响应式对象裁剪或挑选字段，得到新的响应式子对象
---

# `reactiveOmit` / `reactivePick`

> VueUse（vueuse）· 分类：Reactivity 响应式
> 返回目录：[index.md](../index.md)

## 用途

`reactiveOmit` 从响应式对象中剔除若干 key，`reactivePick` 只保留指定 key，结果仍是响应式的。典型用途是提交表单前剔掉 `id`、`createdAt`、前端临时字段，或把大对象中的少数字段单独传给子组件，避免整对象透传导致的多余重渲染。

## 何时使用 / 何时不用

- 用：表单提交前剔除只读字段与 UI 临时字段。
- 用：给子组件只传需要的几个字段。
- 用：从 store 的大对象里派生局部视图。
- 不用：一次性取静态值、之后不再跟随变化，直接用解构或 `pick` 更轻。
- 不用：需要深拷贝或字段重命名映射，改用显式 `computed` 组装。
- 不用：需要深层嵌套裁剪，它只处理第一层 key。

## 签名与返回值

```ts
const omitted = reactiveOmit(source, 'id', 'createdAt')
const picked = reactivePick(source, 'name', 'email')
```

| 参数 / 选项 | 类型                      | 说明与默认值                                                 |
| ----------- | ------------------------- | ------------------------------------------------------------ |
| `source`    | `reactive 对象`           | 被裁剪的源对象，需为响应式才具备跟随能力                     |
| `...keys`   | `string[]`                | `reactiveOmit` 传要剔除的 key；`reactivePick` 传要保留的 key |
| 返回类型    | `ComputedRef<Partial<T>>` | 响应式子对象，读字段需 `.value.key`                          |

返回的是新的派生对象，不修改原对象；源对象新增或删除 key 时结果会跟着更新。

## 使用规范

1. 源必须是响应式对象：传普通对象得到的是静态快照，后续源变化不会反映。
2. 结果不是深响应：嵌套对象仍是原引用，子组件改嵌套字段会直接影响父级，需要隔离时显式拷贝。
3. 模板里用 `picked.name` 会自动解包；JS 里必须写 `picked.value.name`。
4. 别把它当"过滤响应式数组"，它的作用是按 key 裁剪对象字段。
5. `reactivePick` 的 key 传错不会报错，只会得到 `undefined`，建议配合 TS 的 `keyof` 约束。
6. SSR 安全：纯响应式运算，可在 `setup` 顶层调用，但不要在服务端序列化时依赖它判断渲染分支。
7. 只是为了"提交前剔除"时，也可以在提交函数里临时组装，避免多一层 `computed` 依赖。
8. 需要排除大量字段时，用 `reactivePick` 白名单更安全，字段新增不会被意外带上。

## 反例

```ts
// 错误：源是普通对象，后续 source.name 变化不会同步
const source = { name: 'a', id: 1 }
const picked = reactivePick(source, 'name')

// 错误：以为会深拷贝，改嵌套字段污染了原表单
const form = reactive({ user: { name: 'a' }, id: 1 })
const payload = reactiveOmit(form, 'id')
payload.value.user.name = 'b' // 原 form.user.name 也变成 b
```

## 示例

```vue
<script setup lang="ts">
import { reactiveOmit } from '@vueuse/core'
import { reactive, watch } from 'vue'

const form = reactive({
  id: 0,
  name: '',
  email: '',
  createdAt: '',
  submitError: '', // 前端临时字段
})

// 提交前自动剔除只读与 UI 字段
const payload = reactiveOmit(form, 'id', 'createdAt', 'submitError')

async function submit() {
  await api.update(form.id, payload.value)
}

watch(payload, (p) => console.log('待提交字段', Object.keys(p)))
</script>

<template>
  <input v-model="form.name" />
  <input v-model="form.email" />
  <button @click="submit">保存</button>
</template>
```
