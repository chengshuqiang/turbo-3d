---
skill: element-plus
title: Button
category: 基础 / 布局 / 配置
names: [Button]
summary: 操作按钮，主操作用 primary、危险操作用 danger，异步操作必须绑 loading
---

# `Button`

> Element Plus（element-plus）· 分类：基础 / 布局 / 配置 · [返回目录](../index.md)

## 用途

触发一个动作的基础元件：提交表单、打开弹窗、删除数据。通过 `type` 表达语义（主操作、成功、危险）、`plain` / `text` / `link` 表达层级、`loading` 表达进行中，是页面里出现频率最高的组件。

## 何时使用 / 何时不用

- 用：任何点击后执行动作的地方（提交、取消、新增、导出）。
- 用：异步操作需要 `:loading` 防止重复提交。
- 用：表格行内操作用 `link` + `type` 保持轻量。
- 不用：页面跳转且需要被爬虫 / 新标签打开，用 `Link` 或 `<a>`。
- 不用：一组互斥选项，用 `RadioButton` / `Segmented`。

## 关键 API

| 属性 / 事件 / 插槽        | 说明与取值                                            | 默认值或注意事项                                     |
| ------------------------- | ----------------------------------------------------- | ---------------------------------------------------- |
| `type`                    | `primary` / `success` / `warning` / `danger` / `info` | 默认普通样式，主操作固定 `primary`                   |
| `loading`                 | 加载态并自动禁用                                      | 异步提交必须绑定                                     |
| `disabled`                | 禁用                                                  | 与权限、表单校验状态联动                             |
| `plain` / `text` / `link` | 视觉层级递减的三种变体                                | 一个区域只应有一个强主按钮                           |
| `icon`                    | 图标组件                                              | 纯图标按钮必须配 `aria-label`                        |
| `native-type`             | 原生 `type`                                           | 在 `Form` 内默认 `button`，需要提交时显式设 `submit` |
| `size`                    | `large` / `default` / `small`                         | 优先由 `ConfigProvider` 统一                         |
| `@click`                  | 点击事件                                              | 事件对象可用于阻止冒泡                               |

## 使用规范

1. 主操作只能有一个 `type="primary"`，破坏性操作用 `type="danger"`，其余用默认或 `plain`。
2. 异步操作必须绑 `:loading`，加载态会同时禁用点击，避免重复提交；`loading` 与 `disabled` 同步表达状态。
3. 禁止用 `<div @click>` 模拟按钮，会丢失键盘可操作性与禁用态语义。
4. 纯图标按钮必须补 `aria-label` 与 `Tooltip`，否则读屏用户与新手都不知道它做什么。
5. 在 `Form` 内点击按钮意外提交表单时，显式设 `native-type="button"`；需要提交才用 `submit`。
6. 按钮文案用动词（「保存」「导出」），禁止只写「确定」，同时避免超过 4 个字的冗长文案。

## 反例

```vue
<!-- 错误：异步提交没有 loading，用户连点产生多条数据 -->
<el-button type="primary" @click="submit">保存</el-button>

<!-- 错误：用 div 模拟按钮，键盘无法聚焦、禁用态失效 -->
<div class="btn" @click="submit">保存</div>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

const submitting = ref(false)
const canSubmit = ref(true)

async function submit() {
  if (submitting.value) return
  submitting.value = true
  try {
    await api.save() // 真实请求
    ElMessage.success('已保存')
  } finally {
    submitting.value = false // 必须复位
  }
}
</script>

<template>
  <!-- 主操作 primary，异步绑 loading，禁用态同步 -->
  <el-button type="primary" :loading="submitting" :disabled="!canSubmit" @click="submit"
    >保存</el-button
  >
  <el-button native-type="button" :disabled="submitting" @click="canSubmit = false">取消</el-button>
  <el-button type="danger" plain :disabled="submitting">删除</el-button>
</template>
```
