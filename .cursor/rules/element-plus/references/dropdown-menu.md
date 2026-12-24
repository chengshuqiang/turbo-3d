---
skill: element-plus
title: DropdownMenu
category: 导航
names: [DropdownMenu, DropdownItem]
summary: 下拉菜单容器与菜单项，command 全局唯一并在 @command 中集中分发
---

# `DropdownMenu` / `DropdownItem`

> Element Plus（element-plus）· 分类：导航 · [返回目录](../index.md)

## 用途

`DropdownMenu` 是 `Dropdown` 内容区的容器，负责给菜单项统一间距、圆角与滚动；`DropdownItem` 是单个可点击项，支持图标、禁用、分割线。两者配合把一组零散操作收进一个浮层菜单，避免页面上按钮横飞。

## 何时使用 / 何时不用

- 用：表格每行「编辑 / 复制 / 删除」等 3 个以上操作收进菜单。
- 用：顶部账号区的「个人设置 / 退出登录」。
- 用：菜单项需要分组显示时用 `divided` 在关键项（如删除）前加分割线。
- 不用：只有 1~2 个平铺操作，直接放 `Button` 更易发现。
- 不用：需要在浮层里放表单或富内容，改用 `Popover`。

## 关键 API

| 属性 / 事件 / 插槽        | 说明与取值                   | 默认值或注意事项                            |
| ------------------------- | ---------------------------- | ------------------------------------------- |
| `DropdownItem` `command`  | 该项的唯一标识，事件回传     | 必须唯一，推荐用动作字符串而非索引          |
| `DropdownItem` `disabled` | 是否禁用                     | 禁用项仍显示，用于表达「当前不可用」        |
| `DropdownItem` `divided`  | 上方显示分割线               | 只用在语义分组处，不要每项都加              |
| `DropdownItem` `icon`     | 项图标组件                   | 图标只是补充，不能替代文案                  |
| `DropdownMenu` `#default` | 菜单项列表                   | 只能包含 `DropdownItem`，其他节点样式会错位 |
| `Dropdown` `@command`     | 点击项后统一回调 `(command)` | 分发逻辑集中写在这里                        |

## 使用规范

1. `command` 必须全局唯一且语义化（`edit` / `delete`），禁止用数组下标，排序变化后会误触发。
2. 统一在父级 `Dropdown` 的 `@command` 里 `switch` 分发，禁止给每个 item 单独绑 `@click`。
3. 破坏性操作（删除）必须用 `divided` 与上方操作隔开，并在确认弹窗里二次确认。
4. 需要权限控制的操作应置 `disabled` 并给出原因提示，而不是直接隐藏导致用户困惑。
5. `DropdownMenu` 内只放 `DropdownItem`；放 `div`、`el-button` 会破坏键盘方向键导航。
6. 长菜单必须限制高度（父级 `max-height`），否则在低分辨率屏幕上溢出视口。

## 反例

```vue
<!-- 错误：command 重复且绑定在行索引上，删除排在前面就删错行 -->
<el-dropdown @command="handleCommand">
  <el-button>更多</el-button>
  <template #dropdown>
    <el-dropdown-menu>
      <el-dropdown-item :command="index" v-for="(row, index) in rows" :key="row.id">删除</el-dropdown-item>
    </el-dropdown-menu>
  </template>
</el-dropdown>
```

## 示例

```vue
<script setup lang="ts">
import { ElMessage, ElMessageBox } from 'element-plus'

const props = defineProps<{ rowId: string }>()
const emit = defineEmits<{ refresh: [] }>()

async function onCommand(command: string) {
  switch (command) {
    case 'edit':
      emit('refresh')
      break
    case 'copy':
      ElMessage.success('已复制链接')
      break
    case 'delete':
      // 破坏性操作二次确认，取消会 reject
      try {
        await ElMessageBox.confirm('删除后不可恢复，确认删除？', '提示', { type: 'warning' })
      } catch {
        return
      }
      emit('refresh')
      break
  }
}
</script>

<template>
  <el-dropdown trigger="click" @command="onCommand">
    <el-button text>更多操作</el-button>
    <template #dropdown>
      <el-dropdown-menu>
        <el-dropdown-item command="edit">编辑</el-dropdown-item>
        <el-dropdown-item command="copy">复制链接</el-dropdown-item>
        <el-dropdown-item command="delete" divided>删除</el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>
```
