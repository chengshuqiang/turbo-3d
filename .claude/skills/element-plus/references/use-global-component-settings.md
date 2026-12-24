---
skill: element-plus
title: useGlobalComponentSettings
category: 组合式工具（内部导出，谨慎使用）
names: [useGlobalComponentSettings]
summary: 内部组合式函数，一次取全命名空间、语言包、层级与尺寸，供自研组件对齐库内行为
---

# `useGlobalComponentSettings`

> Element Plus（element-plus）· 分类：组合式工具（内部导出，谨慎使用） · [返回目录](../index.md)

## 用途

把自研组件需要的多项全局配置（样式命名空间、语言包、弹层层级、组件尺寸）一次性取全，避免分别调用 `useNamespace` / `useLocale` / `useZIndex` / `useSize`。它让自研组件在语言切换、主题命名空间、尺寸切换时表现与内置组件一致。

## 何时使用 / 何时不用

- 用：封装带浮层与文案的自研组件（日期面板、级联面板的变体）。
- 用：组件需要同时用到 `ns` 生成类名、`t` 翻译内置文案、`nextZIndex` 控制层级。
- 用：自研组件需要跟随 `ConfigProvider` 的 `size` 与 `namespace`。
- 不用：只用到一个配置，直接调对应的单一组合式函数，避免无用依赖。
- 不用：普通业务组件，显式 `props` 传递更清晰、也更容易测试。

## 关键 API

| 属性 / 事件 / 插槽                                 | 说明与取值                  | 默认值或注意事项                                |
| -------------------------------------------------- | --------------------------- | ----------------------------------------------- |
| `useGlobalComponentSettings(block, sizeFallback?)` | 传入类名 block 与尺寸兜底值 | `block` 用于生成 `el-xxx` 类名                  |
| `ns`                                               | 命名空间工具                | 含 `b` / `e` / `m` 与 CSS 变量方法              |
| `locale`                                           | 语言相关能力                | 通常含 `t` 与当前 `lang`                        |
| `zIndex`                                           | 层级能力                    | 提供 `nextZIndex()` 等递增取值                  |
| `size`                                             | 响应式尺寸                  | 跟随 `ConfigProvider`，并受 `sizeFallback` 兜底 |
| 返回值                                             | 组合对象                    | 具体字段以安装版本为准                          |

## 使用规范

1. 属于内部导出，导入路径与返回字段不保证向后兼容，升级前必须回归自研组件。
2. `block` 用组件语义名（如 `date-panel`），不要带 `el-` 前缀，`ns` 会自动拼接。
3. `sizeFallback` 传业务默认尺寸（通常 `'default'`），否则未配置时会得到 `undefined`，样式类名拼不出来。
4. 不要用它替代显式 `props`：对外 API 仍应声明 `size` / `disabled` 等 props，便于业务控制。
5. 浮层层级必须用返回的 `nextZIndex()`，不要写死 `z-index`，否则与库内弹层冲突。
6. 自研组件的类名与 CSS 变量全部经由 `ns` 生成，避免直接写 `el-` 前缀造成命名空间冲突。

## 反例

```vue
<!-- 错误：自研组件手写 el- 前缀并在业务里写死层级，与库内弹层抢 z-index -->
<div class="el-my-panel" style="z-index: 9999">...</div>
```

## 示例

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { useGlobalComponentSettings } from 'element-plus'

const props = defineProps<{ size?: 'large' | 'default' | 'small' }>()

// 一次取全：类名、语言、层级、尺寸
const { ns, locale, zIndex, size } = useGlobalComponentSettings('my-panel', 'default')

const classes = computed(() => [ns.b(), ns.m(size.value ?? 'default')])
const panelStyle = computed(() => ({ zIndex: zIndex.nextZIndex() }))
const title = computed(() => locale.t('el.datepicker.now'))
</script>

<template>
  <div :class="classes" :style="panelStyle">
    <span :class="ns.e('title')">{{ title }}</span>
    <slot />
  </div>
</template>
```
