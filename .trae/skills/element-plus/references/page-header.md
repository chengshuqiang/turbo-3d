---
skill: element-plus
title: PageHeader
category: 导航
names: [PageHeader]
summary: 详情页头部区块，提供返回动作与标题描述，@back 中显式跳回列表路由
---

# `PageHeader`

> Element Plus（element-plus）· 分类：导航 · [返回目录](../index.md)

## 用途

给详情页、编辑页提供统一的头部：左侧返回箭头 + 标题，右侧可放描述或操作说明。它把「怎么回到上一级」这一动作显式化，避免用户依赖浏览器后退按钮。

## 何时使用 / 何时不用

- 用：从列表进入的详情页，需要提供明确的「返回列表」入口。
- 用：页面标题较长、还需要一行描述（订单号、状态、更新时间）。
- 用：需要把面包屑与标题叠在一起时，用 `#breadcrumb` 插槽。
- 不用：普通列表页标题，用 `Card` 的 `#header` 或原生 `h2` 即可。
- 不用：需要在页内切换多个视图，改用 `Tabs`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值         | 默认值或注意事项                     |
| ------------------ | ------------------ | ------------------------------------ |
| `title`            | 页面标题文案       | 默认空；也可用 `#title` 插槽覆盖     |
| `content`          | 标题右侧的描述文字 | 默认空，适合放编号、状态等次要信息   |
| `icon`             | 返回区图标组件     | 默认返回箭头，一般无需修改           |
| `@back`            | 点击左侧返回区触发 | 必须显式跳转，禁止依赖浏览器历史     |
| `#content`         | 自定义描述区       | 可放状态 `Tag`、更新时间等           |
| `#breadcrumb`      | 头部上方面包屑区   | 插槽名随版本略有差异，以安装版本为准 |

## 使用规范

1. `@back` 必须显式 `router.push('/列表路径')`，用 `router.back()` 时用户直接分享链接打开会跳出本站。
2. 返回目标要带上列表页的筛选与分页参数（query），否则用户回到的是重置后的列表。
3. 标题必须与面包屑末级文案一致，避免出现「面包屑叫订单详情、标题叫详情」的割裂。
4. 描述区只放次要信息，禁止把主操作按钮塞进 `content`，操作应独立成右侧按钮组。
5. 页面内已有 `Breadcrumb` 时不要再嵌套 `#breadcrumb`，会出现两行重复路径。
6. 返回动作前如有未保存修改，必须先 `ElMessageBox.confirm` 拦截，避免数据丢失。

## 反例

```vue
<!-- 错误：用 router.back() 返回，直接打开详情页时会退出应用 -->
<el-page-header title="订单详情" @back="router.back()" />
```

## 示例

```vue
<script setup lang="ts">
import { useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'

const props = defineProps<{ orderNo: string; dirty: boolean }>()
const router = useRouter()

async function onBack() {
  // 有未保存修改时先拦截
  if (props.dirty) {
    try {
      await ElMessageBox.confirm('有未保存的修改，确认离开？', '提示', { type: 'warning' })
    } catch {
      return
    }
  }
  // 显式回到列表页，并带回筛选条件
  router.push({ path: '/orders', query: { page: '1' } })
}
</script>

<template>
  <el-page-header title="订单详情" @back="onBack">
    <template #content>
      <span class="sub">单号 {{ orderNo }}</span>
      <el-tag type="success" size="small">已支付</el-tag>
    </template>
  </el-page-header>
</template>
```
