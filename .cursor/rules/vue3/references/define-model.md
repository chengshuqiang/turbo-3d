---
skill: vue3
title: defineModel
category: SFC 宏
names: [defineModel]
summary: 声明 v-model 双向绑定，自动生成 prop 与 update 事件
---

# `defineModel`

> 返回目录：[index.md](../index.md)

## 用途

一行代码声明一个可读写的 `v-model` 绑定，自动生成对应的 prop 与 `update:` 事件。
属于 SFC 编译宏（Vue 3.4+），替代「手写 props + emit('update:modelValue')」的样板代码。

## 何时使用 / 何时不用

- 用：自定义输入组件需要支持 `v-model`。
- 用：需要多个 `v-model:xxx` 命名绑定。
- 用：需要读取 `.trim`、`.number` 等修饰符。
- 不用：只是把值往外传、不需要双向，用 props + `defineEmits`。
- 不用：Vue 3.4 以下的版本，`defineModel` 不可用，以安装版本为准。

## 签名与返回值

```ts
const model = defineModel<T>()
const model = defineModel<T>({ default: '', required: true })
const model = defineModel<T>('checked') // 对应 v-model:checked
const [model, modifiers] = defineModel<string>() // 读取修饰符
```

返回 `Ref`，读写会同步到父级；父级未绑定时本地写入仍然生效。

| 参数 / 选项 | 类型      | 说明与默认值                               |
| ----------- | --------- | ------------------------------------------ |
| `name`      | `string`  | 绑定的 prop 名，省略为 `modelValue`        |
| `default`   | `T`       | 未传入时的默认值                           |
| `required`  | `boolean` | 是否必传，默认 `false`                     |
| `type`      | 构造器    | 需要运行时类型校验时才用，泛型已能声明类型 |

## 使用规范

1. 不要在同一个组件里再用 `props.modelValue` 或 `emits['update:modelValue']`，会重复声明告警。
2. 泛型必须显式给，`defineModel<string>()` 否则推导为 `unknown`。
3. 需要默认值时写在选项里，不要用 `withDefaults` 包一层。
4. 修饰符要按需处理，`.number` 只改绑定行为，取到的值类型仍需自行转换。
5. 子组件不要直接修改 props，读写一律通过返回的 ref。
6. 父级未绑定 `v-model` 时值只存在于子组件内部，不要假设父级一定同步。

## 反例

```ts
// 错误：既手写 props 与 emit，又用 defineModel，声明重复
const props = defineProps<{ modelValue: string }>()
const emit = defineEmits<{ 'update:modelValue': [v: string] }>()
const model = defineModel<string>()

// 错误：直接修改 props
props.modelValue = 'x'
```

## 示例

```vue
<script setup lang="ts">
// 未绑定时回退为空串，泛型显式声明保证类型
const title = defineModel<string>({ default: '' })
// 命名绑定，对应父级 v-model:visible
const visible = defineModel<boolean>('visible', { default: false })
// 读取修饰符
const [amount, amountModifiers] = defineModel<number>('amount')

function onInput(e: Event) {
  title.value = (e.target as HTMLInputElement).value
}
</script>

<template>
  <input :value="title" @input="onInput" />
  <button type="button" @click="visible = !visible">切换</button>
  <span>{{ amountModifiers.currency ? '金额' : '' }}{{ amount }}</span>
</template>
```
