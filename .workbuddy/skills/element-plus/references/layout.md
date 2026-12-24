---
skill: element-plus
title: Layout
category: 基础 / 布局 / 配置
names: [Layout, Container/Header/Aside/Main/Footer]
summary: 后台骨架布局容器，Container 组合 Header/Aside/Main，滚动必须挂在 Main 上
---

# `Layout` / `Container / Header / Aside / Main / Footer`

> Element Plus（element-plus）· 分类：基础 / 布局 / 配置 · [返回目录](../index.md)

## 用途

提供后台管理系统的骨架布局：`Container` 作为外层容器，内部组合顶部 `Header`、左侧 `Aside`、内容 `Main` 与底部 `Footer`。它只负责方向与最小高度，不负责间距与滚动细节。

## 何时使用 / 何时不用

- 用：后台系统的整体框架（顶部栏 + 侧边菜单 + 内容区）。
- 用：需要固定侧边栏、内容区独立滚动。
- 用：需要页面级上下结构（`Container` 纵向 + 顶部 `Header`）。
- 不用：页面内部的内容分区，用 `Card` 或 CSS Grid 即可。
- 不用：只需要左右两栏可拖拽，用 `Splitter`。

## 关键 API

| 属性 / 事件 / 插槽      | 说明与取值                | 默认值或注意事项                           |
| ----------------------- | ------------------------- | ------------------------------------------ |
| `Container` `direction` | `horizontal` / `vertical` | 默认按子元素自动判断，含 `Aside` 时为横向  |
| `Header` `height`       | 顶栏高度                  | 默认 `60px`，与 `Affix` 的 `offset` 要对齐 |
| `Aside` `width`         | 侧边栏宽度                | 默认 `300px`，折叠展开时必须显式给两种宽度 |
| `Footer` `height`       | 底栏高度                  | 默认 `60px`                                |
| `Main`                  | 内容区                    | 通常设为 `overflow: auto` 与 `flex: 1`     |
| `#default`              | 子容器                    | 结构必须是容器套容器，随意嵌套会破坏高度   |

## 使用规范

1. 滚动条必须挂在 `Main` 上（`overflow: auto`），不要挂在 `body`，否则侧边栏会跟着滚走。
2. `Aside` 必须显式 `width`，折叠时给另一宽度（如 `64px`）并加过渡，否则展开会抖动。
3. `Header` 高度要和 `Affix` / `Anchor` 的 `offset` 保持一致，否则吸顶内容被遮住。
4. 整页高度用 `height: 100vh` 或 `100%`（父级链要有高度），否则 `Main` 的溢出滚动不生效。
5. `Header` 内放 `Menu` 时用 `mode="horizontal"`，并给 `ellipsis` 处理溢出。
6. 移动端不应直接复用小屏侧栏展开态，需改为抽屉式导航。

## 反例

```vue
<!-- 错误：滚动挂在 body 上，侧边栏与顶栏跟着滚走；Aside 没有宽度 -->
<el-container>
  <el-header>顶栏</el-header>
  <el-aside>菜单</el-aside>
  <el-main>内容</el-main>
</el-container>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

const collapsed = ref(false)
</script>

<template>
  <!-- 整页高度固定，滚动只发生在 Main -->
  <el-container class="app-shell">
    <el-header height="60px" class="app-header">后台管理系统</el-header>

    <el-container>
      <!-- 折叠时给另一宽度，避免布局抖动 -->
      <el-aside :width="collapsed ? '64px' : '220px'" class="app-aside">
        <el-menu :collapse="collapsed" router default-active="/orders">
          <el-menu-item index="/orders">订单</el-menu-item>
        </el-menu>
      </el-aside>

      <el-main class="app-main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<style scoped>
.app-shell {
  height: 100vh; /* 必须有确定高度 */
}
.app-main {
  overflow: auto; /* 滚动只在这里 */
  padding: 16px;
}
</style>
```
