---
skill: element-plus
title: useLocale
category: 组合式工具（内部导出，谨慎使用）
names: [useLocale]
summary: 内部组合式函数，读取 ConfigProvider 语言包并返回 t 与 lang，供自研组件内置文案使用
---

# `useLocale`

> Element Plus（element-plus）· 分类：组合式工具（内部导出，谨慎使用） · [返回目录](../index.md)

## 用途

让自研组件读取当前 `ConfigProvider` 提供的语言包，从而把「确定 / 取消 / 暂无数据」这类内置文案翻译成当前语言，并在语言切换时响应式更新。返回的 `t` 是取值函数，`lang` 是当前语言标识。

## 何时使用 / 何时不用

- 用：自研组件内含文案，且需要跟随全局语言切换。
- 用：需要判断当前语言（如 `zh-cn`）决定日期格式或排序规则。
- 用：需要读取某段内置文案（`t('el.datepicker.now')`）。
- 不用：业务文案翻译，走项目自己的 i18n，两套体系不要混用。
- 不用：只想拿到尺寸或层级，用 `useSize` / `useZIndex`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                   | 默认值或注意事项                    |
| ------------------ | ---------------------------- | ----------------------------------- |
| `useLocale()`      | 返回语言相关能力             | 必须在 `setup` 中调用               |
| `t(path)`          | 按路径取文案                 | 路径不存在时需自行兜底              |
| `lang`             | 当前语言标识                 | 如 `zh-cn` / `en`，随切换响应式变化 |
| 语言包来源         | `ConfigProvider` 的 `locale` | 未配置时使用默认语言                |
| 返回值结构         | 以安装版本为准               | 属于内部导出，签名可能调整          |

## 使用规范

1. 只在自研组件内部使用，业务页面直接调用会把内部实现耦进业务代码。
2. 未配置 `ConfigProvider` 时取到的是默认语言，必须有兜底文案，不能直接渲染 `undefined`。
3. `t()` 的路径要写全（如 `el.datepicker.now`），写错不会报错，只会显示空字符串。
4. 不要绕过它自建一套内置文案表，否则会出现「组件是中文、自研部分是英文」的混排。
5. 业务文案仍走项目 i18n，避免同一个页面两套翻译机制互相覆盖。
6. 内部导出随版本可能变化，升级 `element-plus` 前要回归自研组件的文案。

## 反例

```vue
<!-- 错误：自研组件里写死中文文案，切换英文后仍然是中文 -->
<template>
  <button>确定</button>
</template>
```

## 示例

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { useLocale } from 'element-plus'

const { t, lang } = useLocale()

// 路径写全并兜底，避免取不到时渲染空白
const confirmText = computed(() => t('el.datepicker.now') || '确定')
const isZh = computed(() => lang.value === 'zh-cn')
</script>

<template>
  <div class="my-panel">
    <span>{{ confirmText }}</span>
    <span class="lang">{{ lang }}</span>
    <span v-if="isZh">中文环境日期格式：YYYY-MM-DD</span>
  </div>
</template>
```
