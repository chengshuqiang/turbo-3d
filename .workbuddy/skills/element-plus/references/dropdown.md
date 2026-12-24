---
skill: element-plus
title: Dropdown
category: 导航
names: [Dropdown]
summary: 把一组次级操作收进浮层菜单，需显式声明 trigger 并保证触发元素可聚焦
---

# `Dropdown`

> Element Plus（element-plus）· 分类：导航 · [返回目录](../index.md)

## 用途

点击或悬浮一个触发元素后，在下方弹出操作菜单，把「更多操作」这类低频动作从主界面收进浮层。默认触发元素是按钮，也可用 `split-button` 拆成「主操作 + 下拉箭头」两段。

## 何时使用 / 何时不用

- 用：表格行操作的「更多」，或页头右上角的账号菜单。
- 用：一组同类操作需要收敛，避免一排超过 3 个按钮。
- 用：主操作 + 次要操作并列时使用 `split-button`。
- 不用：选项用于表单取值（会提交选中结果），改用 `Select`。
- 不用：浮层里要放输入框、表单、说明富文本，改用 `Popover`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                                  | 默认值或注意事项                                 |
| ------------------ | ------------------------------------------- | ------------------------------------------------ |
| `trigger`          | `hover` / `click` / `contextmenu` / `focus` | 默认 `hover`；可访问性要求高的场景显式用 `click` |
| `placement`        | 浮层位置，如 `bottom-start`                 | 默认 `bottom`，靠右边缘时用 `bottom-end` 防溢出  |
| `split-button`     | 左侧主按钮 + 右侧下拉箭头                   | 默认 `false`，主按钮点击触发 `@click`            |
| `hide-on-click`    | 选中后是否关闭菜单                          | 默认 `true`；多选式菜单置 `false`                |
| `disabled`         | 禁用整个下拉                                | 与按钮 `disabled` 语义一致，需同步视觉           |
| `@command`         | 菜单项回调 `(command)`                      | 配合 `DropdownItem` 的 `command` 使用            |
| `@click`           | 仅 `split-button` 时左侧按钮点击            | 普通模式点击触发区不触发该事件                   |
| `#dropdown`        | 弹出菜单插槽                                | 内容应为 `DropdownMenu`                          |

## 使用规范

1. 必须显式声明 `trigger`，不要依赖默认 `hover`；触屏与键盘场景下 hover 不可用。
2. 触发元素必须是 `button` 或已设 `tabindex` 的元素，纯 `<span>` 会让键盘用户无法打开菜单。
3. 菜单项点击统一由 `@command` 处理，`command` 值语义化且唯一。
4. 放在表格右侧固定列时，`placement` 用 `bottom-end`，避免浮层被容器裁切或超出视口。
5. 浮层内容中禁止放复杂表单；同时避免在 `disabled` 状态下仍保留 hover 高亮，造成误导。
6. 行内大量使用 `Dropdown` 时不要每行都渲染完整菜单树，可在 `#dropdown` 内按需 `v-if` 渲染。

## 反例

```vue
<!-- 错误：用 span 当触发器，键盘无法聚焦；未声明 trigger，触屏点不开 -->
<el-dropdown @command="handle">
  <span class="more">更多</span>
  <template #dropdown>
    <el-dropdown-menu>
      <el-dropdown-item command="delete">删除</el-dropdown-item>
    </el-dropdown-menu>
  </template>
</el-dropdown>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ArrowDown } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const visible = ref(false)

function onCommand(command: string) {
  ElMessage.info(`执行：${command}`)
}
</script>

<template>
  <!-- trigger 显式声明为 click，触发区用 button 保证可聚焦 -->
  <el-dropdown trigger="click" placement="bottom-end" :hide-on-click="true" @command="onCommand">
    <el-button
      >更多操作<el-icon class="el-icon--right"><ArrowDown /></el-icon
    ></el-button>
    <template #dropdown>
      <el-dropdown-menu>
        <el-dropdown-item command="export">导出 CSV</el-dropdown-item>
        <el-dropdown-item command="print">打印</el-dropdown-item>
        <el-dropdown-item command="delete" divided>删除</el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>
```
