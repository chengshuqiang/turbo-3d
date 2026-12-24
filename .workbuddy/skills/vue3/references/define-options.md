---
skill: vue3
title: defineOptions
category: SFC 宏
names: [defineOptions]
summary: 在 script setup 中声明组件选项，如 name、inheritAttrs
---

# `defineOptions`

> 返回目录：[index.md](../index.md)

## 用途

在 `<script setup>` 中声明 `name`、`inheritAttrs`、`customOptions` 等普通组件选项。
属于 SFC 编译宏（Vue 3.3+），替代为声明一个选项而额外写 `<script>` 块的做法。

## 何时使用 / 何时不用

- 用：组件需要固定 `name`，供 `KeepAlive include`、devtools、递归组件自引用使用。
- 用：需要设置 `inheritAttrs: false` 手动控制透传属性。
- 用：给组件声明自定义选项供插件或构建工具读取。
- 不用：声明 props / emits / slots，它们有专门宏，写在这里不生效。
- 不用：低版本 Vue 3.3 以下不支持，以安装版本为准。

## 签名与返回值

```ts
defineOptions({ name: 'UserCard', inheritAttrs: false })
```

无返回值；对象内容会被合并到组件的选项定义上。

| 参数 / 选项     | 类型      | 说明与默认值                                  |
| --------------- | --------- | --------------------------------------------- |
| `name`          | `string`  | 组件名，`KeepAlive` 与 devtools 依赖它        |
| `inheritAttrs`  | `boolean` | 是否自动继承透传属性，默认 `true`             |
| `customOptions` | 任意      | 自定义字段，供插件或工具读取                  |
| 限制            | —         | 只能写编译期静态值，不能引用 `setup` 内的变量 |

## 使用规范

1. 宏内不能访问 `setup` 中的变量，所有值必须是字面量或导入的常量。
2. 不要在 `defineOptions` 中写 `props`、`emits`、`expose`，会被忽略或告警。
3. 组件名与文件名保持一致，便于 `KeepAlive` 缓存匹配与错误堆栈定位。
4. 使用 `inheritAttrs: false` 时必须配合 `useAttrs` 手动绑定，否则透传属性丢失。
5. 每个组件只能调用一次，重复调用会编译报错。
6. 递归组件除了声明 `name`，模板中直接使用文件名也可，但显式 `name` 更稳妥。

## 反例

```ts
// 错误：在宏里引用 setup 变量，编译期无法取值
const name = 'UserCard'
defineOptions({ name }) // 需要写死或使用导入的常量

// 错误：试图用 defineOptions 声明 props
defineOptions({ props: { id: String } })
```

## 示例

```vue
<script setup lang="ts">
import { useAttrs } from 'vue'

// 固定组件名，供 KeepAlive include 匹配与 devtools 识别
defineOptions({
  name: 'UserCard',
  inheritAttrs: false, // 手动控制透传属性落点
})

const attrs = useAttrs()
</script>

<template>
  <div class="card">
    <!-- 只把透传属性绑到内层容器，避免覆盖根节点样式 -->
    <div class="card__body" v-bind="attrs">
      <slot />
    </div>
  </div>
</template>
```
