---
skill: vue3
title: useTemplateRef
category: 组合式：组件实例
names: [useTemplateRef]
summary: 按名称获取模板引用，返回只读的浅层 ref，替代同名 ref 绑定
---

# `useTemplateRef`

> 返回目录：[index.md](../index.md)

## 用途

通过字符串名称获取模板中 `ref="xxx"` 绑定的元素或组件实例，返回一个浅层只读 ref。
属于组合式 API 中的组件实例工具（Vue 3.5+），比「声明同名 ref 再绑定」更明确且类型更好写。

## 何时使用 / 何时不用

- 用：需要在 `onMounted` 后访问 DOM 元素。
- 用：需要调用子组件通过 `defineExpose` 暴露的方法。
- 用：`v-for` 中收集多个元素引用。
- 不用：只是绑定事件，模板里直接写 `@click` 即可。
- 不用：Vue 3.5 以下版本，直接声明 `ref(null)` 并同名绑定，以安装版本为准。

## 签名与返回值

```ts
useTemplateRef<T = unknown>(key: string): Readonly<ShallowRef<T | null>>
```

返回浅层 ref，挂载前为 `null`，挂载后为元素或组件实例；`v-for` 场景返回数组。

| 参数 / 选项  | 类型                              | 说明与默认值                            |
| ------------ | --------------------------------- | --------------------------------------- |
| `key`        | `string`                          | 必须与模板 `ref="key"` 的字符串完全一致 |
| 返回值       | `Readonly<ShallowRef<T \| null>>` | 只读，赋值无效                          |
| `v-for` 场景 | `T[]`                             | 多个元素时按顺序收集为数组              |

## 使用规范

1. 名称必须与模板 `ref` 值逐字符一致，拼错只会得到 `null` 而无报错。
2. 返回值只读，不要尝试 `ref.value = el`，需要手动管理时改用普通 `ref`。
3. 挂载前与卸载后都是 `null`，访问前必须判空。
4. 它是浅层 ref，元素内部属性变化不会触发更新，读取时取实时 DOM 属性。
5. 泛型写具体类型（`HTMLInputElement`），不要用 `any`，否则方法无提示。
6. 不要与同名的 `ref` 变量共存，3.5 中同名 `ref` 会优先，导致模板绑定到旧变量。

## 反例

```ts
// 错误：名称与模板不一致，永远拿到 null
const input = useTemplateRef<HTMLInputElement>('inputEl')
// <input ref="input" />
```

## 示例

```vue
<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'

// 泛型写明元素类型，方法提示完整
const inputRef = useTemplateRef<HTMLInputElement>('input')
const itemRefs = useTemplateRef<HTMLLIElement[]>('items')

onMounted(() => {
  // 挂载后才有值，访问前判空
  inputRef.value?.focus()
  console.log(itemRefs.value?.length)
})

function selectFirst() {
  itemRefs.value?.[0]?.scrollIntoView({ block: 'nearest' })
}
</script>

<template>
  <input ref="input" />
  <ul>
    <li v-for="item in 3" :key="item" ref="items">{{ item }}</li>
  </ul>
</template>
```
