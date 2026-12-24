---
skill: ant-design-vue
title: ConfigProvider
category: 通用 General
names: [ConfigProvider]
summary: 在根节点统一配置 locale、theme、prefixCls 与弹层容器，让全站组件共享同一套主题与语言。
---

# `ConfigProvider`

> 返回目录：[index.md](../index.md)

## 用途

为子树提供全局配置：语言包、主题 token 与算法、组件尺寸、弹层挂载节点。解决主题改造与国际化需要逐个组件传参的问题。视觉上不渲染任何内容，只注入上下文。

## 何时使用 / 何时不用

- 用：应用入口配置中文语言包、暗色主题、全局组件尺寸。
- 用：局部区域需要不同主题（如预览区用暗色），在该区域再包一层。
- 用：弹层在滚动容器内被裁切，需要统一 `getPopupContainer`。
- 不用：只改单个组件的样式，直接用组件属性或局部样式即可。
- 不用：只想改 CSS 变量而不涉及组件行为，用主题 token 覆盖即可。

## 关键 API

| 属性 / 事件 / 插槽  | 说明与取值                         | 默认值或注意事项         |
| ------------------- | ---------------------------------- | ------------------------ |
| `locale`            | 语言包，如 `zhCN`                  | 需与 dayjs 语言同步设置  |
| `theme`             | `{ token, algorithm, components }` | 算法可传数组叠加         |
| `prefixCls`         | 类名前缀                           | 微前端隔离时使用         |
| `componentSize`     | `small` / `middle` / `large`       | 影响全局表单类组件       |
| `direction`         | `ltr` / `rtl`                      | 阿拉伯语等场景使用       |
| `getPopupContainer` | 弹层挂载节点函数                   | 解决弹层被裁剪的关键配置 |
| `#default`          | 应用内容                           | 一般只包一层             |

## 使用规范

1. 全站只在 `App.vue` 或入口包一层，局部差异化主题才额外嵌套。
2. `locale` 必须与 dayjs 的 `dayjs.locale()` 同时设置，否则日期组件星期文案不生效。
3. 主题优先改 `token`，不要覆盖 `.ant-*` 类名的 CSS，升级后选择器会失效。
4. 弹层被 `overflow: hidden` 裁剪时配置 `getPopupContainer`，返回触发节点或 `body`。
5. `componentSize` 会影响所有表单控件，切换前要检查表格内的紧凑布局。
6. 微前端场景设置独立 `prefixCls`，防止与主应用样式互相污染。

## 反例

```vue
<!-- 错误：只设置了 locale，未同步 dayjs 语言，日期仍是英文 -->
<a-config-provider :locale="zhCN">
  <router-view />
</a-config-provider>
```

## 示例

```vue
<script setup lang="ts">
import { ConfigProvider, theme } from 'ant-design-vue'
import zhCN from 'ant-design-vue/es/locale/zh_CN'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'

// 组件语言与 dayjs 语言必须一起设置
dayjs.locale('zh-cn')
</script>

<template>
  <a-config-provider
    :locale="zhCN"
    :theme="{ algorithm: theme.defaultAlgorithm, token: { colorPrimary: '#1677ff' } }"
    :get-popup-container="(node: HTMLElement) => node.parentNode as HTMLElement"
  >
    <router-view />
  </a-config-provider>
</template>
```
