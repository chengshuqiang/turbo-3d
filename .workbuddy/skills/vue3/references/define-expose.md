---
skill: vue3
title: defineExpose
category: SFC 宏
names: [defineExpose]
summary: 显式暴露组件实例上的方法与属性，供父级模板引用调用
---

# `defineExpose`

> 返回目录：[index.md](../index.md)

## 用途

在 `<script setup>` 中显式声明哪些成员可以通过模板引用从父组件访问。
属于 SFC 编译宏，因为 `script setup` 默认是封闭的，不调用它父级拿不到任何内部成员。

## 何时使用 / 何时不用

- 用：父级确实需要调用子组件方法，如 `open()`、`validate()`、`reset()`。
- 用：父级需要读取子组件内部计算结果（只读数据）。
- 用：封装表单组件，对外暴露校验与聚焦能力。
- 不用：能通过 props 与事件表达的数据流，保持单向更易维护。
- 不用：为了「方便」暴露整个内部状态，会破坏封装并让父子强耦合。

## 签名与返回值

```ts
defineExpose<T extends Record<string, any>>(exposed: T): void
```

无返回值；传入对象的成员会被挂到组件实例的 `exposed` 上，父级通过模板引用访问。

| 参数 / 选项 | 类型                  | 说明与默认值                          |
| ----------- | --------------------- | ------------------------------------- |
| `exposed`   | `Record<string, any>` | 需要暴露的方法与属性集合              |
| 返回值      | `void`                | 无返回                                |
| 访问方式    | 父级模板引用          | `ref.value?.method()`，仅暴露成员可见 |

## 使用规范

1. 只暴露必要方法，暴露面越小越容易长期兼容。
2. 暴露的 `ref` 会被自动解包，父级拿到的是值而不是 ref 对象。
3. 父级调用前必须判空，组件可能因 `v-if` 未渲染导致引用为 `null`。
4. TypeScript 中父级 `ref` 的类型需显式声明为 `InstanceType<typeof Child>`，否则方法无提示。
5. 不要在 `onMounted` 之前调用暴露方法，子组件此时可能尚未挂载。
6. 暴露的方法内部要处理好自身状态未就绪的情况，父级不保证调用时机。
7. 避免暴露可变对象，父级修改会绕过子组件的内部约束。

## 反例

```ts
// 错误：不调用 defineExpose，父级 ref.value 上没有任何方法
<script setup lang="ts">
function validate() { /* ... */ }
</script>

// 错误：把整个内部响应式状态暴露出去
defineExpose({ state, internalCache });
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

const inputRef = ref<HTMLInputElement | null>(null)
const error = ref('')

function validate() {
  error.value = inputRef.value?.value ? '' : '请输入内容'
  return !error.value
}

function focus() {
  inputRef.value?.focus()
}

// 只暴露父级需要的两个方法
defineExpose({ validate, focus })
</script>

<template>
  <input ref="inputRef" />
  <span v-if="error">{{ error }}</span>
</template>
```
