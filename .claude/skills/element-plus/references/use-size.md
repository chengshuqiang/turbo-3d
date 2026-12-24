---
skill: element-plus
title: useSize
category: 组合式工具（内部导出，谨慎使用）
names: [useSize]
summary: 内部组合式函数，让自研组件继承 ConfigProvider 与父级的尺寸并保持响应式
---

# `useSize`

> Element Plus（element-plus）· 分类：组合式工具（内部导出，谨慎使用） · [返回目录](../index.md)

## 用途

把「组件自身 `size` → 表单上下文 `size` → 全局 `size`」的优先级封装成一个响应式引用，供自研组件直接使用。这样自研控件能跟随 `ConfigProvider` 的尺寸切换，不需要业务逐个传参。

## 何时使用 / 何时不用

- 用：自研输入类组件需要跟随全局 `size`。
- 用：需要在 `ConfigProvider` 切换尺寸时自动更新类名。
- 用：需要给尺寸提供业务默认值（如 `default`）。
- 不用：业务页面直接用 `ConfigProvider` 的 `size` 或组件 `size` prop 即可。
- 不用：只需要一次性读取尺寸（不需要响应式），直接读配置。

## 关键 API

| 属性 / 事件 / 插槽          | 说明与取值                                          | 默认值或注意事项          |
| --------------------------- | --------------------------------------------------- | ------------------------- |
| `useSize(props, fallback?)` | 传入含 `size` 的 props                              | 返回响应式尺寸            |
| 返回值                      | `Ref<'large' \| 'default' \| 'small' \| undefined>` | 需自行给 `undefined` 兜底 |
| 优先级                      | props.size → 上下文 → 全局                          | 与库内组件保持一致        |
| `fallback`                  | 兜底尺寸                                            | 不传时可能为 `undefined`  |
| 导入来源                    | `element-plus` 内部模块                             | 签名可能随版本变化        |

## 使用规范

1. 必须在 `setup` 中调用并传入组件的 `props` 对象，传普通对象会失去响应式。
2. 返回值可能为 `undefined`，拼接类名或样式前必须兜底（如 `size.value ?? 'default'`）。
3. 只在自研组件内部使用，业务层请用 `ConfigProvider` 或组件自身的 `size`。
4. 尺寸只影响视觉类名，不要用它做业务判断（如「小尺寸时不显示某些字段」）。
5. 属于内部导出，升级前需回归自研组件的尺寸表现。
6. 组件若同时支持 `size="large"` 与数字像素，需要自己区分并处理，`useSize` 只返回档位。

## 反例

```vue
<!-- 错误：没有兜底，未配置全局尺寸时类名变成 is-undefined -->
<script setup lang="ts">
const props = defineProps<{ size?: string }>()
const size = useSize(props)
</script>
<template>
  <div :class="`is-${size}`">内容</div>
</template>
```

## 示例

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { useSize } from 'element-plus'

const props = defineProps<{ size?: 'large' | 'default' | 'small' }>()

// 传入 props 保持响应式，并提供兜底尺寸
const size = useSize(props, 'default')
const sizeClass = computed(() => `is-${size.value ?? 'default'}`)
</script>

<template>
  <div class="my-field" :class="sizeClass">
    <slot />
  </div>
</template>
```
