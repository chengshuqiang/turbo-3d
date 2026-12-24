---
skill: element-plus
title: Segmented
category: 数据展示
names: [Segmented]
summary: 分段控制器，用于 2~6 个互斥视图切换，v-model 绑当前值与 options 对齐
---

# `Segmented`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

把少量互斥选项渲染成一条带滑块指示的分段按钮，点击后在选项间切换。视觉比 `Tabs` 更紧凑、比 `RadioButton` 更像「视图切换器」，常用于列表 / 卡片视图切换、时间粒度切换。

## 何时使用 / 何时不用

- 用：2~4 个互斥视图或口径切换，需要紧凑的横向控件。
- 用：需要在切换时显示滑动指示器，强调「当前所在段」。
- 用：选项文案短（2~4 个汉字），一排能放下。
- 不用：选项超过 6 个，空间不够，改用 `Tabs` 或 `Select`。
- 不用：切换的是不同路由页面，用 `Menu` + 路由；需要表单校验的字段选择用 `Radio`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                    | 默认值或注意事项                                   |
| ------------------ | ----------------------------- | -------------------------------------------------- |
| `v-model`          | 当前选中值                    | 必须是 `options` 中某一项的值                      |
| `options`          | 选项数组                      | 支持字符串 / 数字，或 `{ label, value, disabled }` |
| `block`            | 撑满父容器宽度                | 默认 `false`，移动端常用                           |
| `size`             | `large` / `default` / `small` | 与同区其他控件保持一致                             |
| `disabled`         | 整体禁用                      | 无权限时禁用并说明原因                             |
| `@change`          | 选中变化 `(value)`            | 切换后需要重新请求数据的位置                       |
| `#default`         | 自定义选项内容 `{ item }`     | 可加图标，注意高度一致性                           |

## 使用规范

1. `v-model` 的初始值必须存在于 `options` 中，否则初次渲染没有任何高亮，滑块位置也会错。
2. 选项值类型必须统一（全字符串或全数字），混用会导致 `v-model` 匹配失败。
3. 切换会触发数据请求时，在 `@change` 里同步把分页复位到第 1 页。
4. 选项控制在 2~6 个，`block` 模式在宽屏下会被拉得过宽，需限制最大宽度。
5. 需要可访问性语义时必须补 `aria-label`（分段控件默认没有对应的原生控件语义）。
6. 不要用它承载「提交后才生效」的表单字段，分段控件表达的是即时视图切换。

## 反例

```vue
<!-- 错误：v-model 初值 'table' 不在 options 里，页面初始没有任何选中态 -->
<script setup lang="ts">
const view = ref('table') // options 只有 list / card
</script>
<el-segmented v-model="view" :options="['list', 'card']" />
```

## 示例

```vue
<script setup lang="ts">
import { ref, watch } from 'vue'

type ViewMode = 'list' | 'card'
const view = ref<ViewMode>('list')
const page = ref(1)

// 切换视图后复位分页并重新取数
watch(view, () => {
  page.value = 1
  // 真实项目：fetchList()
})
</script>

<template>
  <!-- 值与 options 严格对齐，选项简短 -->
  <el-segmented v-model="view" :options="['list', 'card']" aria-label="切换列表视图" />
</template>
```
