---
skill: vue3
title: component
category: 内置组件
names: [Component, <component :is>]
summary: 通过 is 属性在运行时切换渲染的组件或原生标签
---

# `Component` / `<component :is>`

> 返回目录：[index.md](../index.md)

## 用途

在同一挂载点按运行时变量切换渲染不同组件或原生标签，无需写大量 `v-if` 分支。
属于内置组件中的动态组件机制，`is` 接收组件对象、已注册组件名或原生标签名。

## 何时使用 / 何时不用

- 用：标签页、多步骤表单、按类型渲染不同编辑器。
- 用：按配置驱动的页面区块渲染（配置里存组件名或组件对象）。
- 用：布局插槽需要父级决定具体组件实现。
- 不用：分支固定且只有两三个，`v-if` 更直观易读。
- 不用：只是切换样式，用 `:class` 就够了。

## 签名与返回值

```vue
<component :is="Comp" v-bind="compProps" @change="onChange" />
<component is="div">原生标签也可作为 is 的值</component>
```

无返回值；`is` 变化时旧组件被卸载、新组件被创建（被 `KeepAlive` 包裹时除外）。

| 参数 / 选项 | 类型                  | 说明与默认值                               |
| ----------- | --------------------- | ------------------------------------------ |
| `is`        | `string \| Component` | 组件对象、已注册名或原生标签名，建议传对象 |
| 透传属性    | 任意 props            | 通过 `v-bind` 传给当前渲染的组件           |
| 事件        | `@event`              | 绑定在 `<component>` 上，转发给当前组件    |
| 状态        | 无                    | 切换默认销毁重建，需缓存时配合 `KeepAlive` |

## 使用规范

1. `is` 必须带冒号绑定变量，写 `is="current"` 会被当成字面量标签名 `current`。
2. 优先传组件对象而非字符串名，字符串依赖注册表且丢失类型检查与摇树能力。
3. 存放组件对象的变量用 `shallowRef` 或 `markRaw`，避免组件定义被深度代理。
4. 使用字符串名时确保已全局或局部注册，否则渲染成未知标签。
5. 需要保留切换前状态时用 `<KeepAlive>` 包裹，并保证组件有 `name`。
6. 传参差异较大时用 `v-bind` 绑定对象，避免在不匹配组件上挂多余属性。

## 反例

```vue
<!-- 错误：没有冒号，渲染的是名为 current 的未知标签 -->
<component is="current" />
<!-- 错误：组件对象被 reactive 深度代理，出现性能与序列化警告 -->
<component :is="state.currentComp" />
```

## 示例

```vue
<script setup lang="ts">
import { markRaw, ref, shallowRef } from 'vue'
import TextEditor from './TextEditor.vue'
import CodeEditor from './CodeEditor.vue'

type Mode = 'text' | 'code'
// 组件定义用 markRaw 标记，shallowRef 只关心整体替换
const registry = { text: markRaw(TextEditor), code: markRaw(CodeEditor) }
const mode = shallowRef<Mode>('text')
const content = ref('')
</script>

<template>
  <!-- 传组件对象：类型安全且不依赖注册表 -->
  <component :is="registry[mode]" v-model="content" @save="onSave" />
</template>
```
