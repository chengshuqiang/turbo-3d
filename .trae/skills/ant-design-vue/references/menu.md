---
skill: ant-design-vue
title: Menu
category: 导航 Navigation
names: [Menu]
summary: 侧边导航用 mode="inline"，selectedKeys 随路由受控更新，菜单数据由路由表生成而非手写。
---

# `Menu`

> 返回目录：[index.md](../index.md)

## 用途

组织多级导航入口并指示当前位置，解决后台系统页面多、层级深的问题。视觉上是纵向或横向的链接列表，选中项带主题色。

## 何时使用 / 何时不用

- 用：后台侧边导航、页头顶部导航。
- 用：需要与路由联动高亮当前页。
- 不用：页内内容切换，改用 `Tabs`；筛选项切换用 `Segmented`。
- 不用：操作列表，改用 `Dropdown`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                           | 默认值或注意事项      |
| ------------------ | ------------------------------------ | --------------------- |
| `items`            | 含 `key` / `label` / `children`      | 推荐写法              |
| `mode`             | `vertical` / `horizontal` / `inline` | 侧栏用 `inline`       |
| `selectedKeys`     | 选中项，配 `v-model:selectedKeys`    | 值需与 `key` 类型一致 |
| `openKeys`         | 展开子菜单，配 `v-model:openKeys`    | 折叠态下失效          |
| `theme`            | `light` / `dark`                     | 与 `Sider` 主题一致   |
| `@click`           | 点击菜单项，参数含 `key`             | 在此执行路由跳转      |

## 使用规范

1. 按需引入 `import { Menu } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 菜单数据由路由表或权限数据生成，不要在模板里手写每个菜单项。
3. `selectedKeys` 用 `watch` 监听 `route.path` 更新，否则刷新后高亮丢失。
4. `key` 统一用字符串路径，并与路由有明确映射，避免类型不一致。

## 反例

```vue
<!-- 错误：selectedKeys 写成静态值，切换路由后高亮不跟随 -->
<a-menu mode="inline" :selected-keys="['/home']" :items="items" />
```

## 示例

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Menu } from 'ant-design-vue'

const route = useRoute()
const router = useRouter()
// key 与路由 path 一一对应
const items = [
  { key: '/home', label: '首页' },
  { key: '/orders', label: '订单', children: [{ key: '/orders/list', label: '订单列表' }] },
]
const openKeys = ref<string[]>(['/orders'])
const selectedKeys = computed(() => [route.path])
</script>

<template>
  <a-menu
    mode="inline"
    theme="dark"
    :items="items"
    :selected-keys="selectedKeys"
    v-model:openKeys="openKeys"
    @click="({ key }) => router.push(String(key))"
  />
</template>
```
