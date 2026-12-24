---
skill: vue3
title: v-on
category: 内置指令
names: [v-on]
summary: 绑定事件监听，支持内联语句、方法引用与常用修饰符
---

# `v-on`

> 返回目录：[index.md](../index.md)

## 用途

为元素或组件绑定事件监听器，简写为 `@`，支持修饰符控制冒泡、默认行为与触发次数。
属于内置指令，组件上的事件对应子组件通过 `defineEmits` 触发的事件。

## 何时使用 / 何时不用

- 用：绑定点击、输入、键盘等原生事件。
- 用：监听子组件 `defineEmits` 声明的事件。
- 用：需要 `.stop`、`.prevent`、`.once` 等行为修饰。
- 不用：监听数据变化执行逻辑，用 `watch`。
- 不用：封装 DOM 行为复用，用自定义指令。

## 签名与返回值

```vue
<button @click="count++">加一</button>
<button @click="onSave">保存</button>
<button @click.stop.prevent="onSave">保存</button>
<input @keyup.enter="submit" />
```

无返回值；方法引用形式自动接收事件对象，写了括号则需显式传 `$event`。

| 参数 / 选项 | 类型                                          | 说明与默认值                     |
| ----------- | --------------------------------------------- | -------------------------------- |
| `@事件名`   | `string`                                      | 原生事件名或子组件 emit 的事件名 |
| 修饰符      | `.stop` `.prevent` `.once` `.passive` `.self` | 可链式叠加，顺序有意义           |
| 按键修饰符  | `.enter` `.esc` `.tab` 等                     | 用于键盘事件过滤                 |
| 动态事件    | `@[eventName]`                                | 事件名运行时决定                 |

## 使用规范

1. 方法引用形式（不写括号）能直接拿到事件对象，需要传参时用 `$event` 显式传入。
2. 修饰符顺序影响行为，`.self.stop` 与 `.stop.self` 不等价。
3. 滚动性能敏感场景使用 `.passive`，避免阻止滚动造成卡顿。
4. 子组件未声明的事件会落进 `$attrs` 自动绑定到根元素，需要时显式 `defineEmits`。
5. 循环中避免创建匿名函数，方法引用可减少闭包开销。
6. 动态事件名来自外部输入时要白名单校验，避免绑定出预期外的事件。

## 反例

```vue
<!-- 错误：写了括号却没传事件对象，回调里拿不到 e -->
<button @click="onSave()">保存</button>
<!-- 错误：想阻止冒泡却用了 .once -->
<button @click.once="onSave">保存</button>
```

## 示例

```vue
<script setup lang="ts">
const emit = defineEmits<{ change: [value: string] }>()

function onSave(event: MouseEvent) {
  // 方法引用形式可直接拿到事件对象
  console.log((event.target as HTMLElement).tagName)
}

function onInput(event: Event) {
  emit('change', (event.target as HTMLInputElement).value)
}
</script>

<template>
  <!-- 修饰符可链式叠加 -->
  <a href="/docs" @click.stop.prevent="onSave">文档</a>
  <input @input="onInput" @keyup.enter="emit('change', 'submit')" />
  <!-- 需要传参时显式传 $event -->
  <button type="button" @click="(e) => onSave(e)">保存</button>
</template>
```
