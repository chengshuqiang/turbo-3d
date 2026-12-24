---
skill: element-plus
title: ConfigProvider
category: 基础 / 布局 / 配置
names: [ConfigProvider]
summary: 全局配置容器，统一 locale、size、zIndex 与 namespace，避免逐组件传参
---

# `ConfigProvider`

> Element Plus（element-plus）· 分类：基础 / 布局 / 配置 · [返回目录](../index.md)

## 用途

在应用根节点包一层，统一控制所有组件的语言包、默认尺寸、弹层层级起点与样式命名空间。它解决「每个页面各自传 size / locale」的重复劳动，也是接入国际化与微前端的入口。

## 何时使用 / 何时不用

- 用：项目需要中文以外的语言，或需要切换语言。
- 用：整站组件统一使用 `small` / `large` 尺寸。
- 用：微前端场景需要 `namespace` 隔离多份 Element Plus 样式。
- 用：需要统一调整弹层 `zIndex` 起点（如页面内有更高层的自研浮层）。
- 不用：只为改主题色，直接用 CSS 变量（`--el-color-primary`）更轻。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                                    | 默认值或注意事项                            |
| ------------------ | --------------------------------------------- | ------------------------------------------- |
| `locale`           | 语言包对象，如 `zhCn`                         | 来自 `element-plus/es/locale/lang/zh-cn`    |
| `size`             | `large` / `default` / `small`                 | 作用于全部子组件，优先级低于组件自身 props  |
| `z-index`          | 弹层层级基数                                  | 自研浮层要围绕这个基数设计                  |
| `namespace`        | CSS 类名前缀                                  | 默认 `el`，改动后所有类名与变量前缀随之变化 |
| `button`           | 按钮全局配置，如 `{ autoInsertSpace: false }` | 控制两个汉字之间是否自动加空格              |
| `message`          | 消息全局配置，如 `{ max: 3 }`                 | 控制同时显示的最大条数                      |
| `#default`         | 应用内容                                      | 必须包住整个应用，否则配置不生效            |

## 使用规范

1. 只在应用根节点（`App.vue` 最外层）包一次，页面内重复包裹会产生多层覆盖，行为难以追踪。
2. `locale` 必须用响应式的语言包变量，切换语言时要能即时生效，不能写死 import 的对象。
3. 不要在业务组件里零散传 `size`，统一由 `ConfigProvider` 决定，避免同类控件大小不一。
4. 修改 `namespace` 后，自定义样式里的 `--el-*` 变量与 `.el-*` 类名都要同步，否则样式全丢。
5. `z-index` 要与自研浮层（图表 tooltip、自定义弹层）统一规划，避免互相遮盖。
6. 语言包只影响组件内置文案（分页、日期面板），业务文案仍走项目自己的 i18n。

## 反例

```vue
<!-- 错误：在页面内局部包一层并写死语言包，切换语言后这里永远不更新 -->
<el-config-provider :locale="zhCn">
  <el-pagination :total="100" />
</el-config-provider>
```

## 示例

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import en from 'element-plus/es/locale/lang/en'

const lang = ref<'zh-cn' | 'en'>('zh-cn')
// 响应式语言包，切换后组件内置文案立即更新
const locale = computed(() => (lang.value === 'zh-cn' ? zhCn : en))
</script>

<template>
  <el-config-provider
    :locale="locale"
    size="default"
    :z-index="2000"
    :button="{ autoInsertSpace: false }"
  >
    <el-button @click="lang = lang === 'zh-cn' ? 'en' : 'zh-cn'">切换语言</el-button>
    <el-pagination :total="100" layout="total, prev, pager, next" />
  </el-config-provider>
</template>
```
