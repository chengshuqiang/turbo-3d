---
skill: ant-design-vue
title: Drawer
category: 反馈 Feedback
names: [Drawer]
summary: 侧滑抽屉承载表单或详情，v-model:open 受控，destroy-on-close 复位内容，宽度按内容量级设定。
---

# `Drawer`

> 返回目录：[index.md](../index.md)

## 用途

从屏幕侧边滑出承载表单、详情或筛选面板，在不离开当前页面时完成一段子流程。视觉上是覆盖侧边的面板，带遮罩与关闭按钮。

## 何时使用 / 何时不用

- 用：新增/编辑表单，需要保留列表上下文。
- 用：移动端筛选面板。
- 不用：必须处理完才能继续的强阻断，改用 `Modal`。
- 不用：只是短提示，改用 `Popover` 或 `Tooltip`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                          | 默认值或注意事项          |
| ------------------ | ----------------------------------- | ------------------------- |
| `open`             | 是否显示，配 `v-model:open`         | 不使用旧 `visible`        |
| `title`            | 标题                                | 也可用 `#title` 插槽      |
| `width`            | 宽度，数字或百分比                  | 表单常用 480~640          |
| `placement`        | `right` / `left` / `top` / `bottom` | 默认 `right`              |
| `destroyOnClose`   | 关闭时销毁内容                      | 模板写 `destroy-on-close` |
| `@close`           | 关闭回调                            | 在此复位表单与状态        |
| `#footer`          | 底部操作区                          | 提交按钮放这里            |

## 使用规范

1. 按需引入 `import { Drawer } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 受控属性是 `v-model:open`，用 `visible` 会导致抽屉关不掉。
3. 表单类抽屉必须加 `destroy-on-close`，否则第二次打开残留旧值与校验态。
4. 关闭时同时 `resetFields()` 并清空编辑 id，保证新增与编辑共用组件时不串数据。

## 反例

```vue
<!-- 错误：用 visible 受控且不销毁，第二次打开残留旧数据 -->
<a-drawer :visible="open" title="编辑">
  <a-input v-model:value="form.name" />
</a-drawer>
```

## 示例

```vue
<script setup lang="ts">
import { reactive, ref } from 'vue'
import { Drawer } from 'ant-design-vue'

const open = ref(false)
const form = reactive({ name: '' })

const close = () => {
  open.value = false
  // 关闭时复位，防止下次打开残留
  form.name = ''
}
</script>

<template>
  <a-button type="primary" @click="open = true">编辑</a-button>
  <a-drawer v-model:open="open" title="编辑" :width="480" destroy-on-close @close="close">
    <a-input v-model:value="form.name" placeholder="名称" />
    <template #footer>
      <a-button @click="close">取消</a-button>
      <a-button type="primary">保存</a-button>
    </template>
  </a-drawer>
</template>
```
