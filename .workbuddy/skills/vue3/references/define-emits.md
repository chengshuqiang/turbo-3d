---
skill: vue3
title: defineEmits
category: SFC 宏
names: [defineEmits]
summary: 声明组件对外事件及参数类型，替代 emits 选项
---

# `defineEmits`

> 返回目录：[index.md](../index.md)

## 用途

在 `<script setup>` 中声明组件会触发的事件，并拿到带类型的 `emit` 函数。
属于 SFC 编译宏，事件声明会同时用于运行时校验与 TypeScript 类型推导。

## 何时使用 / 何时不用

- 用：子组件需要向父组件通知交互结果（`change`、`submit`、`close`）。
- 用：实现 `update:xxx` 双向绑定事件。
- 用：需要事件参数有类型校验与编辑器提示。
- 不用：需要双向绑定且只关心单个值，优先用 `defineModel` 更简洁。
- 不用：跨层级传递事件，用 `provide/inject` 或状态库。

## 签名与返回值

```ts
const emit = defineEmits<{ change: [value: string]; close: [] }>()
const emit = defineEmits<{ change: [value: string] }>() // 调用签名写法亦可
const emit = defineEmits(['change', 'close']) // 运行时数组形式
```

返回 `emit` 函数：`emit('change', payload)`，参数类型由声明决定。

| 参数 / 选项 | 类型                        | 说明与默认值                                     |
| ----------- | --------------------------- | ------------------------------------------------ |
| 类型声明    | `{ 事件名: [参数类型...] }` | 推荐写法，元组即参数列表                         |
| 数组形式    | `string[]`                  | 无类型信息，仅做运行时声明                       |
| 事件名      | `string`                    | 声明用 camelCase，模板监听可用 kebab-case        |
| 校验选项    | `object`                    | `emits: { change: (v) => boolean }` 需用选项写法 |

## 使用规范

1. 用类型声明而非数组，否则参数丢失类型且容易触发未声明事件警告。
2. 声明名与你 `emit` 调用名必须一致，声明了 `change` 却 `emit('changed')` 会在开发期告警。
3. `update:xxx` 事件名中的 `xxx` 与 prop 名保持一致，父级 `v-model:xxx` 才能命中。
4. 事件参数保持在 3 个以内，更多信息打包成对象，便于后续扩展。
5. 不要用 `emit` 传递可变对象引用让父级直接修改，应传新值。
6. TS 中避免 `any` 参数，父级监听器因此失去类型保护。

## 反例

```ts
// 错误：声明了 change，却触发 changed，事件不会被父级接收
const emit = defineEmits<{ change: [value: string] }>()
emit('changed', 'x')

// 错误：用数组声明，参数类型完全丢失
const emit2 = defineEmits(['change'])
```

## 示例

```vue
<script setup lang="ts">
// 元组形式声明参数类型，父级模板可获得完整提示
const emit = defineEmits<{
  change: [value: string]
  submit: [payload: { id: string; name: string }]
  close: []
}>()

function onInput(e: Event) {
  emit('change', (e.target as HTMLInputElement).value)
}
function handleSubmit() {
  emit('submit', { id: '1', name: '张三' })
}
</script>

<template>
  <input @input="onInput" />
  <button type="button" @click="handleSubmit">提交</button>
  <button type="button" @click="emit('close')">关闭</button>
</template>
```
