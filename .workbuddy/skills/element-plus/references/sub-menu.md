---
skill: element-plus
title: SubMenu
category: 导航
names: [SubMenu]
summary: 菜单里的可展开分组，index 唯一，折叠态只弹一级浮层，层级不要超过两层
---

# `SubMenu`

> Element Plus（element-plus）· 分类：导航 · [返回目录](../index.md)

## 用途

把一个 `Menu` 拆成「父项 + 子项」的二级结构，点击父项后展开子菜单或弹出浮层。它本身不承载路由，只是层级容器，子项才是可点击的 `MenuItem`。

## 何时使用 / 何时不用

- 用：后台导航存在「订单管理 → 订单列表 / 退款单」这类父子关系。
- 用：横向菜单里需要下拉展开一组入口。
- 用：折叠态（`collapse`）下用浮层展示子项，此时只需一级 `SubMenu`。
- 不用：只有一层菜单，直接平铺 `MenuItem`，多一层点击成本。
- 不用：菜单项过多需要归类但不折叠，改用 `MenuItemGroup`。

## 关键 API

| 属性 / 事件 / 插槽              | 说明与取值                  | 默认值或注意事项                          |
| ------------------------------- | --------------------------- | ----------------------------------------- |
| `index`                         | 该子菜单的唯一标识          | 必填且全局唯一，与子项的 `index` 不能重复 |
| `#title`                        | 父项显示内容（图标 + 文字） | 折叠态只显示图标，必须补文字或提示        |
| `#default`                      | 子菜单内容                  | 只放 `MenuItem` / 下一级 `SubMenu`        |
| `popper-class`                  | 浮层自定义类名              | 用于控制浮层宽度与最大高度                |
| `show-timeout` / `hide-timeout` | 展开 / 收起的延迟（ms）     | 默认 `300`，鼠标移动快时可适当加大防闪    |
| `disabled`                      | 禁用整个子菜单              | 子项全部不可点，用于无权限模块            |

## 使用规范

1. `index` 必须与所有 `MenuItem` 的 `index` 全局唯一，重复会让展开态与高亮互相干扰。
2. 层级最多两层；折叠态只支持一级浮层，三层结构在收起后无法访问。
3. `#title` 内保持「图标 + 文字」顺序，保证与同级的 `MenuItem` 视觉对齐。
4. 浮层样式只通过 `popper-class` 覆盖，禁止直接改 `.el-menu--popup` 内部类。
5. 子项数据异步加载时，加载完成前不要渲染空的 `SubMenu`，否则会出现可点但无内容的浮层。
6. 无权限的模块用 `disabled` 保留结构，或在渲染前过滤掉整个 `SubMenu`，不要留下空父项。

## 反例

```vue
<!-- 错误：父级 index 与子项 index 重复，且嵌套了三层，折叠后第三层无法访问 -->
<el-menu collapse>
  <el-sub-menu index="/orders">
    <template #title>订单</template>
    <el-menu-item index="/orders">列表</el-menu-item>
    <el-sub-menu index="/orders/refund">
      <template #title>退款</template>
      <el-menu-item index="/orders/refund/list">退款单</el-menu-item>
    </el-sub-menu>
  </el-sub-menu>
</el-menu>
```

## 示例

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { Document } from '@element-plus/icons-vue'

const route = useRoute()
const activePath = computed(() => route.path)
</script>

<template>
  <el-menu router :default-active="activePath" unique-opened>
    <!-- 父级 index 用模块前缀，子项用完整 path，保证唯一 -->
    <el-sub-menu index="order">
      <template #title>
        <el-icon><Document /></el-icon>
        <span>订单管理</span>
      </template>
      <el-menu-item index="/orders/list">订单列表</el-menu-item>
      <el-menu-item index="/orders/refund">退款单</el-menu-item>
    </el-sub-menu>
  </el-menu>
</template>
```
