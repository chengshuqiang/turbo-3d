---
skill: element-plus
title: Tabs
category: 导航
names: [Tabs, TabPane]
summary: 页内多视图切换，v-model 绑定 pane 的 name，需要按需加载时用 lazy 与 tab-change
---

# `Tabs` / `TabPane`

> Element Plus（element-plus）· 分类：导航 · [返回目录](../index.md)

## 用途

在同一路由内切换多块内容（如「基本信息 / 权限 / 日志」），用一行标签页代替长页面滚动。`Tabs` 管理选中项与样式（card、border-card），`TabPane` 承载每块内容并支持 `lazy` 延迟渲染。

## 何时使用 / 何时不用

- 用：详情页把多组字段按语义分块，避免超长单页。
- 用：同一实体下的多个列表视图（已支付 / 未支付）切换。
- 用：需要可关闭标签（`closable` / `editable`）做多开页签时，配合 `@tab-remove` 自行维护数组。
- 不用：切换的是不同路由页面，应使用路由 + `Menu`，方便分享与刷新。
- 不用：2~4 个互斥视图且样式轻量，可用 `Segmented`；纯流程进度用 `Steps`。

## 关键 API

| 属性 / 事件 / 插槽         | 说明与取值                          | 默认值或注意事项                          |
| -------------------------- | ----------------------------------- | ----------------------------------------- |
| `v-model`                  | 当前激活 `TabPane` 的 `name`        | 不传则默认第一个；`name` 类型必须一致     |
| `type`                     | `''` / `card` / `border-card`       | 默认普通样式，后台详情页推荐 `card`       |
| `tab-position`             | `top` / `right` / `bottom` / `left` | 默认 `top`                                |
| `closable` / `editable`    | 是否可关闭 / 可增删                 | 默认 `false`；`editable` 同时显示新增按钮 |
| `@tab-change`              | 激活项变化 `(name)`                 | 用于按需请求数据，替代 watch              |
| `@tab-click`               | 点击标签 `(pane, event)`            | 点击当前项也会触发，注意去重              |
| `@tab-remove` / `@tab-add` | 关闭 / 新增标签                     | 必须自行维护 `v-model` 与 pane 列表       |
| `TabPane` `lazy`           | 首次激活才渲染内容                  | 默认 `false`，重内容页签建议开启          |

## 使用规范

1. `name` 必须唯一且类型统一（全字符串或全数字），混用会造成 `v-model` 匹配失败、切不动。
2. 内容需要请求数据时监听 `@tab-change` 或给 `TabPane` 加 `lazy`，禁止在 `mounted` 里一次性拉全部页签。
3. 关闭页签时必须在 `@tab-remove` 里同步更新 `v-model`，只删数组会留下指向已删除 `name` 的选中态。
4. `@tab-click` 在点击当前标签时也会触发，重复请求要做「同名直接 return」判断。
5. 页签数量超过 8 个应改为下拉导航或路由，横向滚动标签的可用性很差。
6. 标签页是导航语义，纯图标标签必须补文字或 `aria-label`，否则读屏无法识别。

## 反例

```vue
<!-- 错误：v-model 绑数字 0，但 pane 的 name 是字符串，切换无效 -->
<el-tabs v-model="activeTab">
  <el-tab-pane label="基本信息" name="basic">...</el-tab-pane>
  <el-tab-pane label="操作日志" name="log">...</el-tab-pane>
</el-tabs>
<!-- const activeTab = ref(0) -->
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

type TabName = 'basic' | 'permission' | 'log'
const activeTab = ref<TabName>('basic')
const loaded = ref<Record<string, boolean>>({})

function onTabChange(name: TabName) {
  // 同名重复触发时直接返回，避免重复请求
  if (loaded.value[name]) return
  loaded.value[name] = true
  // 真实项目：await api.loadTab(name)
}
</script>

<template>
  <el-tabs v-model="activeTab" type="card" @tab-change="onTabChange">
    <el-tab-pane label="基本信息" name="basic">
      <p>基础资料与联系方式</p>
    </el-tab-pane>
    <el-tab-pane label="权限配置" name="permission" lazy>
      <p>角色与数据范围</p>
    </el-tab-pane>
    <el-tab-pane label="操作日志" name="log" lazy>
      <el-empty description="暂无日志" />
    </el-tab-pane>
  </el-tabs>
</template>
```
