---
skill: element-plus
title: MenuItem
category: 导航
names: [MenuItem, MenuItemGroup]
summary: 菜单叶子项与分组容器，index 全局唯一（推荐用路由 path），分组不可嵌套
---

# `MenuItem` / `MenuItemGroup`

> Element Plus（element-plus）· 分类：导航 · [返回目录](../index.md)

## 用途

`MenuItem` 是 `Menu` 内可点击的叶子项，承载图标、文案与选中态；`MenuItemGroup` 把若干项归为一组并显示组标题，用于菜单项较多的场景。两者都不自己管理状态，选中态完全由父级 `Menu` 通过 `index` 匹配 `default-active` 决定。

## 何时使用 / 何时不用

- 用：后台侧边导航的最终可跳转项，`index` 直接写路由 `path`。
- 用：菜单超过 10 项时用 `MenuItemGroup` 加组标题（如「业务管理 / 系统设置」）。
- 用：需要禁用某项（无权限）时置 `disabled`，保留可见性。
- 不用：需要展开子项，改用 `SubMenu`；`MenuItemGroup` 不能承担折叠。
- 不用：操作类动作（删除、导出），改用 `Button` 或 `Dropdown`。

## 关键 API

| 属性 / 事件 / 插槽      | 说明与取值                    | 默认值或注意事项                      |
| ----------------------- | ----------------------------- | ------------------------------------- |
| `MenuItem` `index`      | 项的唯一标识（字符串）        | 必填且全局唯一，重复会导致高亮错乱    |
| `MenuItem` `route`      | 点击时跳转的路由对象          | 仅在父级 `Menu` 开启 `router` 时生效  |
| `MenuItem` `disabled`   | 禁用该项                      | 禁用项不触发 `select` 与跳转          |
| `MenuItemGroup` `title` | 分组标题文案                  | 必填，否则出现无标题的空分组          |
| `#default`（Item）      | 项内容，可放 `el-icon` 与文字 | 折叠态只显示图标，务必配 `title` 提示 |
| `#title`（Group）       | 自定义分组标题                | 一般直接用 `title` 属性即可           |

## 使用规范

1. `index` 必须全局唯一，推荐直接用路由 `path`；用自增数字会在动态菜单下冲突。
2. `MenuItem` 的 `#default` 内顺序固定为图标 + 文字，保证折叠态与展开态对齐一致。
3. 折叠态（父级 `collapse`）只有图标可见，必须补 `title` 或 `Tooltip`，否则用户无法辨认。
4. `MenuItemGroup` 禁止嵌套分组，两层以上请改用 `SubMenu` 组织层级。
5. 权限控制优先用 `disabled` + `Tooltip` 说明原因，整项删除会让用户以为功能缺失。
6. 菜单项文案由 `route.meta.title` 统一维护，禁止在模板里硬编码中文，方便国际化。

## 反例

```vue
<!-- 错误：index 用数组下标，两个分组下都出现 0/1，高亮互相串台 -->
<el-menu :default-active="activePath">
  <el-menu-item-group title="业务">
    <el-menu-item v-for="(item, i) in biz" :key="item.path" :index="i">{{ item.title }}</el-menu-item>
  </el-menu-item-group>
  <el-menu-item-group title="系统">
    <el-menu-item v-for="(item, i) in sys" :key="item.path" :index="i">{{ item.title }}</el-menu-item>
  </el-menu-item-group>
</el-menu>
```

## 示例

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Setting, Document } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
// 选中态由路由推导，刷新后仍能高亮
const activePath = computed(() => route.path)

const bizMenus = [
  { path: '/orders', title: '订单管理', icon: Document },
  { path: '/products', title: '商品管理', icon: Document },
]
const sysMenus = [{ path: '/settings', title: '系统设置', icon: Setting, disabled: false }]

function go(path: string) {
  router.push(path)
}
</script>

<template>
  <el-menu :default-active="activePath" @select="go">
    <el-menu-item-group title="业务管理">
      <el-menu-item v-for="item in bizMenus" :key="item.path" :index="item.path">
        <el-icon><component :is="item.icon" /></el-icon>
        <span>{{ item.title }}</span>
      </el-menu-item>
    </el-menu-item-group>
    <el-menu-item-group title="系统维护">
      <el-menu-item
        v-for="item in sysMenus"
        :key="item.path"
        :index="item.path"
        :disabled="item.disabled"
      >
        <el-icon><component :is="item.icon" /></el-icon>
        <span>{{ item.title }}</span>
      </el-menu-item>
    </el-menu-item-group>
  </el-menu>
</template>
```
