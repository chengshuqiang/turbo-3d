---
skill: element-plus
title: Menu
category: 导航
names: [Menu]
summary: 后台主导航菜单，default-active 绑定当前路由 path，route 模式与手动 push 二选一
---

# `Menu`

> Element Plus（element-plus）· 分类：导航 · [返回目录](../index.md)

## 用途

提供纵向或横向的全局导航菜单，支持折叠成图标栏、手风琴展开、以及 `SubMenu` 多级嵌套。选中态、展开态均由 `index` 与 `default-active` 匹配得出，是后台系统左侧导航栏的标准实现。

## 何时使用 / 何时不用

- 用：后台管理系统的左侧一级/二级导航，配合 `collapse` 做折叠。
- 用：顶部横向导航（`mode="horizontal"`），配合 `ellipsis` 收纳溢出的项。
- 用：需要与 vue-router 联动时，`:default-active="$route.path"` 保持刷新后高亮正确。
- 不用：页内多视图切换（同一路由内切内容），改用 `Tabs`。
- 不用：仅 2~3 个入口的简单跳转，用 `Link` 或 `Breadcrumb` 更轻。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                        | 默认值或注意事项                               |
| ------------------ | --------------------------------- | ---------------------------------------------- |
| `default-active`   | 当前激活项的 `index`              | 默认空；必须绑定响应式路由值，否则刷新丢失高亮 |
| `mode`             | `vertical` / `horizontal`         | 默认 `vertical`                                |
| `collapse`         | 折叠为图标栏                      | 默认 `false`；折叠后需给每项配提示文案         |
| `unique-opened`    | 只保持一个子菜单展开              | 默认 `false`，侧边栏建议开启                   |
| `router`           | 用 `index` 作为路由 path 自动跳转 | 默认 `false`；开启后禁止再在 `@select` 里 push |
| `ellipsis`         | 横向模式隐藏溢出项                | 默认 `true`，可收进「更多」浮层                |
| `@select`          | 选中项回调 `(index, indexPath)`   | 手动跳转统一写在这里                           |
| `@open` / `@close` | 子菜单展开 / 收起 `(index)`       | 可用于懒加载子菜单数据                         |

## 使用规范

1. `default-active` 必须绑定响应式的当前路由（如 `computed(() => route.path)`），禁止写死字符串。
2. `router` 模式与 `@select` 里手动 `push` 只能二选一，同时用会触发两次跳转。
3. 开启 `collapse` 时，`MenuItem` 必须补 `title` 或包 `Tooltip`，否则只剩图标无从辨认。
4. 折叠态的 `SubMenu` 只弹一级浮层，菜单层级设计不要超过两层。
5. `index` 与路由 `path` 严格一致（含前导 `/`），否则高亮与跳转都会错位。
6. 菜单数据量大时按权限在渲染前过滤，禁止渲染后再 `display: none` 隐藏，避免 DOM 冗余。

## 反例

```vue
<!-- 错误：同时开启 router 又手动 push，一次点击跳转两次；default-active 写死 -->
<el-menu router default-active="/orders" @select="(index) => router.push(index)">
  <el-menu-item index="/orders">订单管理</el-menu-item>
  <el-menu-item index="/products">商品管理</el-menu-item>
</el-menu>
```

## 示例

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { Document, Setting } from '@element-plus/icons-vue'

const route = useRoute()
const isCollapse = ref(false)
// 与路由同步，刷新后仍能正确高亮
const activePath = computed(() => route.path)

const menus = [
  { path: '/orders', title: '订单管理', icon: Document },
  { path: '/settings', title: '系统设置', icon: Setting },
]
</script>

<template>
  <div class="layout">
    <el-button @click="isCollapse = !isCollapse">{{ isCollapse ? '展开' : '收起' }}</el-button>

    <!-- 开启 router 后不再手动 push，index 即路由 path -->
    <el-menu
      router
      :default-active="activePath"
      :collapse="isCollapse"
      :collapse-transition="false"
      unique-opened
      class="side-menu"
    >
      <el-menu-item v-for="item in menus" :key="item.path" :index="item.path" :title="item.title">
        <el-icon><component :is="item.icon" /></el-icon>
        <template #title>{{ item.title }}</template>
      </el-menu-item>
    </el-menu>
  </div>
</template>
```
