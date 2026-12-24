---
skill: vue3
title: ref
category: 响应式：核心
names: [ref]
summary: 创建可持有任意值的响应式引用，脚本用 .value，模板自动解包
---

# `ref`

> 返回目录：[index.md](../index.md)

## 用途

创建带 `.value` 的响应式引用，可持有基本类型、对象、数组乃至任意值，赋值即触发更新。
属于响应式核心 API，是最通用的响应式容器，跨函数传递与整体替换场景优先选它。

## 何时使用 / 何时不用

- 用：基本类型状态，如计数、开关、输入值。
- 用：需要整体替换的对象或数组，替换 `.value` 即触发更新。
- 用：需要在函数之间传递的可变引用（composable 返回值）。
- 不用：字段很多且只改属性的表单对象，用 `reactive` 免去处处 `.value`。
- 不用：第三方实例、图表对象，用 `shallowRef` 避免深度代理。

## 签名与返回值

```ts
ref<T>(value: T): Ref<T>
ref<T = any>(): Ref<T | undefined>
```

返回 `Ref` 对象，唯一属性为 `.value`；在模板顶层使用时会自动解包。

| 参数 / 选项 | 类型              | 说明与默认值                                       |
| ----------- | ----------------- | -------------------------------------------------- |
| `value`     | `T`               | 初始值；对象会被转为深层响应式代理                 |
| 返回值      | `Ref<T>`          | `.value` 可读写且是响应式的                        |
| 解包规则    | 模板 / `reactive` | 模板顶层与 `reactive` 对象内自动解包，数组中不解包 |

## 使用规范

1. 脚本中读写必须带 `.value`，模板顶层会自动解包，不要再写 `.value`。
2. 放进数组或 `Map` 里的 `ref` 不会自动解包，取值仍需 `.value`。
3. 泛型要显式给联合类型，`ref<User | null>(null)` 优于 `ref(null)`。
4. 存第三方实例或大数组时改用 `shallowRef`，避免无意义的深层代理。
5. SSR 中初始值两端必须一致，不要在初始化时读取 `window` 或随机数。

## 反例

```ts
const count = ref(0)
// 错误：脚本中漏写 .value，赋值给的是 ref 对象本身
count = 1
// 错误：模板已自动解包，再写 .value 会渲染出 undefined
```

## 示例

```vue
<script setup lang="ts">
interface User {
  id: string
  name: string
}

const user = ref<User | null>(null) // 未就绪用 null，并显式声明联合类型
const loading = ref(false)
let seq = 0

async function load(id: string) {
  const current = ++seq // 竞态序号：只接受最后一次结果
  loading.value = true
  try {
    const data = await fetchUser(id)
    if (current !== seq) return // 丢弃过期响应
    user.value = data // 整体替换，直接触发更新
  } finally {
    if (current === seq) loading.value = false
  }
}
</script>

<template>
  <!-- 模板自动解包，不写 .value -->
  <span>{{ loading ? '加载中' : (user?.name ?? '未登录') }}</span>
</template>
```
