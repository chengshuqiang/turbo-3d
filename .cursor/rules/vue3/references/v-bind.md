---
skill: vue3
title: v-bind
category: 内置指令
names: [v-bind]
summary: 动态绑定属性或组件 props，支持对象批量透传与动态键名
---

# `v-bind`

> 返回目录：[index.md](../index.md)

## 用途

把表达式结果绑定到元素属性或组件 props 上，也支持用对象一次性透传多个属性。
属于内置指令，简写为 `:`，是模板中最基础的动态数据入口。

## 何时使用 / 何时不用

- 用：绑定 `href`、`src`、`disabled` 等动态属性。
- 用：把一组属性对象整体透传给子组件。
- 用：属性名在运行时才确定，使用 `:[key]` 动态键。
- 不用：绑定事件，用 `v-on`（`@`）。
- 不用：只是切换 class，用 `:class` 对象语法更易读。

## 签名与返回值

```vue
<img :src="url" />
<Child v-bind="propsObject" />
<div :[attrName]="value" />
```

无返回值；同名属性重复出现时，模板中后写的生效。

| 参数 / 选项    | 类型                     | 说明与默认值                     |
| -------------- | ------------------------ | -------------------------------- |
| 值             | 任意表达式               | `null`/`undefined` 会移除该属性  |
| `v-bind="obj"` | `Record<string, any>`    | 批量绑定，可与单个绑定混用       |
| `:[key]`       | `string`                 | 动态属性名，值为 `null` 时移除   |
| 修饰符         | `.prop` `.attr` `.camel` | 强制按 property / attribute 绑定 |

## 使用规范

1. 布尔属性传 `false` 会移除，需要区分「未传」与 `false` 时用 `null`/`undefined` 表达。
2. 批量 `v-bind="obj"` 会把所有键透传到 DOM，多余的键会变成无意义属性，先裁剪。
3. 同名属性以模板中后出现的为准，静态属性与动态绑定混用时确认书写顺序。
4. `class` 与 `style` 与静态值合并而非覆盖，其他属性则是替换。
5. 动态键名来自用户输入时要白名单校验，避免绑出预期外的属性。
6. 组件上未声明为 props 的属性会进入 `$attrs`，注意透传层级。

## 反例

```vue
<!-- 错误：把包含无关字段的对象整体透传到元素上 -->
<div v-bind="row" />
<!-- 错误：动态键来自外部输入，可能绑出 onclick 等危险属性 -->
<a :[userKey]="userValue">链接</a>
```

## 示例

```vue
<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ href: string; target?: '_blank' | '_self' }>()

// 只挑选需要的键，避免多余属性透传到 DOM
const linkAttrs = computed(() => ({
  href: props.href,
  target: props.target ?? '_self',
  rel: props.target === '_blank' ? 'noopener noreferrer' : undefined,
}))
</script>

<template>
  <a v-bind="linkAttrs"><slot /></a>
</template>
```
