---
skill: element-plus
title: Row / Col
category: 基础 / 布局 / 配置
names: [Row, Col]
summary: 24 等分栅格布局，Col 的 span 之和不超过 24，响应式断点用 xs/sm/md/lg/xl 显式声明
---

# `Row` / `Col`

> Element Plus（element-plus）· 分类：基础 / 布局 / 配置 · [返回目录](../index.md)

## 用途

把一行水平空间切成 24 等分，`Col` 通过 `span` 声明占几份，配合 `gutter` 控制列间距、`justify` / `align` 控制整行对齐。需要在不同屏宽下改变列宽时，用 `xs` / `sm` / `md` / `lg` / `xl` 声明各断点的占比，从而实现响应式表单、卡片列表与筛选条布局。

## 何时使用 / 何时不用

- 用：筛选项、表单字段需要按屏宽从 1 列变 2 列、4 列。
- 用：卡片列表需要 24 等分的规则排列，且要统一列间距。
- 用：需要 `offset` 做左偏移、`push` / `pull` 做列顺序调整。
- 不用：只是给若干元素加等距间距，用 `Space` 更轻。
- 不用：后台整体骨架（侧边栏 + 头部 + 主区），用 `Container` / `Aside` / `Header` / `Main`。
- 不用：复杂二维布局（跨行、跨列、任意比例），直接用 CSS Grid，栅格只有 24 等分一维切分。

## 关键 API

| 属性                             | 适用组件 | 说明与取值                                                                     | 默认值或注意事项                                                              |
| -------------------------------- | -------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| `gutter`                         | `Row`    | 列间距，单位 px                                                                | 必填数字；实现上给 `Col` 加左右 padding、给 `Row` 加负 margin                 |
| `justify`                        | `Row`    | `start` / `end` / `center` / `space-around` / `space-between` / `space-evenly` | 控制整行水平对齐，需要定宽列时才有意义                                        |
| `align`                          | `Row`    | `top` / `middle` / `bottom`                                                    | 控制整行垂直对齐                                                              |
| `tag`                            | `Row`    | 渲染的 HTML 标签                                                               | 语义化场景改 `section` 等，默认 `div`                                         |
| `span`                           | `Col`    | 0~24 的整数                                                                    | 同一行 `span` 之和超过 24 会换行，按 24 规划                                  |
| `offset`                         | `Col`    | 0~24 的整数                                                                    | 左侧留白格数，与 `span` 之和同样不能超过 24                                   |
| `push` / `pull`                  | `Col`    | 0~24 的整数                                                                    | 仅调整视觉顺序，DOM 顺序不变，影响 Tab 焦点顺序                               |
| `xs` / `sm` / `md` / `lg` / `xl` | `Col`    | 数字或 `{ span, offset, push, pull }`                                          | 断点：`xs<768`、`sm≥768`、`md≥992`、`lg≥1200`、`xl≥1920`，不声明则沿用 `span` |

## 使用规范

1. 同一行内所有 `Col` 的 `span` 之和必须等于 24（或配合 `offset` 后不超过 24），否则最后几列会被挤到下一行，且行高不齐。
2. 响应式只写需要的断点，未声明的断点会回退到 `span`；把最大屏的占比写进 `span`、再逐级声明小屏更省代码。
3. `gutter` 必须写成数字绑定（`:gutter="16"`），它给 `Col` 加的是左右 padding，因此 `Col` 内的卡片不要再叠加同样的外边距，否则间距翻倍。
4. 栅格只负责分栏，不负责内部间距；列内的卡片、表单项仍用 `Space` 或自身 margin 控制。
5. 断点值按 Element Plus 内置值使用（`xs<768`、`sm≥768`、`md≥992`、`lg≥1200`、`xl≥1920`），不要按 UI 设计稿自行改写，具体以安装版本的样式变量为准。
6. 需要「左侧固定宽 + 右侧自适应」时，不要用 24 等分硬算，改用 `display: flex` 或 `Layout` 的 `Aside`。
7. `push` / `pull` 只改变视觉位置，屏幕阅读器与键盘 Tab 仍按 DOM 顺序走，交互型内容不要用它调顺序。
8. 表格、长表单的密集布局不要嵌套多层 `Row`/`Col`，层级过深会让浏览器计算每一列宽度，滚动时出现卡顿。

## 反例

```vue
<!-- 错误：三个 span=10 的列之和 30，第三列被挤到下一行 -->
<el-row :gutter="16">
  <el-col :span="10"><FilterA /></el-col>
  <el-col :span="10"><FilterB /></el-col>
  <el-col :span="10"><FilterC /></el-col>
</el-row>

<!-- 错误：gutter 写成字符串，列间距不生效 -->
<el-row gutter="16">
  <el-col :span="12"><CardA /></el-col>
</el-row>
```

## 示例

```vue
<script setup lang="ts">
import { reactive } from 'vue'

const filters = reactive({ keyword: '', status: '', owner: '' })
</script>

<template>
  <!-- 大屏 4 列、中屏 2 列、小屏 1 列；gutter 用数字绑定 -->
  <el-row :gutter="16" align="middle">
    <el-col :xs="24" :sm="12" :md="6">
      <el-input v-model="filters.keyword" placeholder="关键词" clearable />
    </el-col>
    <el-col :xs="24" :sm="12" :md="6">
      <el-select v-model="filters.status" placeholder="状态" clearable>
        <el-option label="启用" value="enabled" />
        <el-option label="停用" value="disabled" />
      </el-select>
    </el-col>
    <el-col :xs="24" :sm="12" :md="6">
      <el-select v-model="filters.owner" placeholder="负责人" clearable />
    </el-col>
    <!-- 四列 span 之和为 24，操作按钮排在同一行 -->
    <el-col :xs="24" :sm="12" :md="6">
      <el-button type="primary">查询</el-button>
      <el-button>重置</el-button>
    </el-col>
  </el-row>
</template>
```
