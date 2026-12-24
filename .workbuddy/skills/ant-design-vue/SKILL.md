---
name: ant-design-vue
title: Ant Design Vue
package: ant-design-vue
version: 4.x
description: Ant Design Vue 开发规范与组件用法：通用/布局/导航/数据录入/数据展示/反馈六大类 a-* 组件的适用场景、关键 props 与禁止写法，Form.useForm / Form.Item.useStatus / theme.useToken / App.useApp、message/notification/Modal 静态 API、ConfigProvider 主题与国际化、@ant-design/icons-vue 图标与按需引入。当项目依赖 ant-design-vue、模板出现 a-* 组件，或需要 Vue 3 企业级组件库的选型、表单校验、表格分页、Modal 弹窗与主题定制规范时使用。
tags: [vue3, ui, admin, form, components]
docs: https://antdv.com/components/overview-cn
---

# Ant Design Vue 开发规范

## 适用场景

- 项目已依赖 `ant-design-vue`，模板里出现 `a-*` 组件，需要判断写法是否符合 v4 规范。
- 需要确认某个交互该用哪个组件：表单校验、可编辑表格、Modal/Drawer 弹窗、二次确认。
- 需要正确使用 `Form.useForm()`、`theme.useToken()`、`App.useApp()` 等组合式 API。
- 需要配置主题（`theme.token`/`algorithm`）、国际化（`locale`）、按需引入与图标引入。
- 排查 `v-model:value` 不生效、校验不触发、message 无主题上下文等问题。

## 使用流程

1. 先确认项目安装的包与主版本（查 `package.json` 与 lock 文件），不同大版本的 API 不通用。
2. 在本 skill 的 [index.md](index.md) 按业务意图锁定条目，再打开对应的 `references/<file>.md`，不要一次性读全部。
3. 按该条目的"关键 API / 使用规范"写代码；属性名、事件名、导出名以安装版本的官方文档为准，不凭记忆补参数。
4. 完成后逐条对照本文件"自检清单"，并跑项目自身的类型检查、Lint 与构建。

## 通用规范

1. **引入方式**：全量注册与按需 `unplugin-vue-components` + `AntDesignVueResolver` 只能二选一；按需时配 `importStyle` 与 `resolveIcons`，避免样式重复或缺失。
2. **双向绑定**：Ant Design Vue 统一用 `v-model:value`（`Switch`/`Checkbox` 用 `v-model:checked`，`Tabs` 用 `v-model:activeKey`），禁止写裸 `v-model`。
3. **类型**：`ref` 标注 `FormInstance`、`TableColumnsType<T>` 等官方类型，禁止 `any`；`columns` 用类型约束而不是字符串数组。
4. **状态**：请求 `loading` 在 `finally` 复位；提交按钮绑 `:loading`；空态用 `a-empty`，`a-table` 走 `#emptyText`。
5. **错误处理**：`form.validate()` / `validateFields()` 失败即 reject，必须 `try/catch`；`Modal.confirm` 取消也会 reject，需要 `catch`。
6. **表单一致性**：`a-form :model`、`a-form-item name`、控件 `v-model:value` 三者字段名必须一致；动态字段用 `a-form-list`。
7. **表格约定**：`row-key` 必填且业务唯一；服务端分页用 `pagination` 对象受控 + `@change` 回写；单元格自定义统一走 `#bodyCell`。
8. **弹窗**：`Modal`/`Drawer` 用 `:open` 受控（v4 已废弃 `visible`），关闭时 `destroyOnClose` + `resetFields()` 清理表单。
9. **主题**：只改 `ConfigProvider` 的 `theme.token`/`algorithm`，禁止覆盖 `.ant-*` 内部类；暗色用 `theme.darkAlgorithm` 而不是手写颜色。
10. **国际化与可访问性**：根节点 `ConfigProvider` 配 `locale`；纯图标按钮必须补 `aria-label`；`message`/`modal` 一律从 `App.useApp()` 取，保证上下文与主题一致。

## 组件 / API 目录

共 83 个条目，已拆分为 `references/` 下的单文件：**先读 [index.md](index.md) 选型，再按需打开对应文件**，不要一次性读取全部。

| 分类                  | 条目数 |
| --------------------- | ------ |
| 通用 General          | 8      |
| 布局 Layout           | 7      |
| 导航 Navigation       | 8      |
| 数据录入 Data Entry   | 23     |
| 数据展示 Data Display | 19     |
| 反馈 Feedback         | 10     |
| 组合式 API / Hooks    | 8      |

完整清单与文件映射见 [index.md](index.md)。

## 代码模板

```vue
<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { FormInstance, TableColumnsType } from 'ant-design-vue'
import { App } from 'ant-design-vue'
import { PlusOutlined } from '@ant-design/icons-vue'

const { message, modal } = App.useApp() // 带主题与 locale 上下文
const formRef = ref<FormInstance>()
const loading = ref(false)
const rows = ref<Row[]>([])
const pagination = reactive({ current: 1, pageSize: 10, total: 0, showSizeChanger: true })
const form = reactive({ name: '', type: 'a' })

const columns: TableColumnsType<Row> = [
  { title: '名称', dataIndex: 'name', key: 'name' },
  { title: '类型', dataIndex: 'type', key: 'type', width: 120 },
  { title: '操作', key: 'action', width: 160, fixed: 'right' },
]

async function fetchList() {
  loading.value = true
  try {
    const res = await api.list({ page: pagination.current, size: pagination.pageSize })
    rows.value = res.items
    pagination.total = res.count
  } finally {
    loading.value = false // 必须在 finally 复位
  }
}

async function submit() {
  try {
    await formRef.value?.validate()
  } catch {
    return
  } // 校验失败即 reject
  await api.create({ ...form })
  message.success('创建成功')
}

function handleTableChange(pag: { current?: number; pageSize?: number }) {
  const sizeChanged = pag.pageSize !== undefined && pag.pageSize !== pagination.pageSize
  pagination.current = sizeChanged ? 1 : (pag.current ?? 1) // 改页大小回第一页，避免越界
  pagination.pageSize = pag.pageSize ?? pagination.pageSize
  fetchList() // 分页状态回写后再请求
}

function remove(row: Row) {
  modal.confirm({
    title: '确认删除该记录？',
    okType: 'danger',
    onOk: async () => {
      await api.remove(row.id)
      await fetchList()
    },
  })
}
</script>

<template>
  <a-form ref="formRef" :model="form" :label-col="{ span: 5 }" :wrapper-col="{ span: 17 }">
    <a-form-item label="名称" name="name" :rules="[{ required: true, message: '请输入名称' }]">
      <a-input v-model:value="form.name" allow-clear :maxlength="50" />
    </a-form-item>
    <a-form-item label="类型" name="type"
      ><a-select v-model:value="form.type" :options="[{ value: 'a', label: 'A' }]"
    /></a-form-item>
    <a-form-item :wrapper-col="{ offset: 5, span: 17 }">
      <a-button type="primary" :loading="loading" @click="submit"
        ><template #icon><PlusOutlined /></template>创建</a-button
      >
    </a-form-item>
  </a-form>

  <a-table
    :columns="columns"
    :data-source="rows"
    :loading="loading"
    :pagination="pagination"
    row-key="id"
    @change="handleTableChange"
  >
    <template #bodyCell="{ column, record }">
      <a-button v-if="column.key === 'action'" type="link" danger @click="remove(record)"
        >删除</a-button
      >
    </template>
    <template #emptyText><a-empty description="暂无数据" /></template>
  </a-table>
</template>
```

## 常见错误对照

| 现象                                 | 根因                                       | 正确做法                                                         |
| ------------------------------------ | ------------------------------------------ | ---------------------------------------------------------------- |
| 输入框打字没反应、值不更新           | 用了裸 `v-model`                           | 改成 `v-model:value`（`Switch`/`Checkbox` 用 `v-model:checked`） |
| 表单校验永不触发                     | `a-form-item` 缺 `name` 或与模型字段不一致 | `name` 写成模型字段路径（嵌套用数组）                            |
| 点提交控制台出现未捕获 Promise       | `validate()` 失败即 reject                 | `try/catch` 包裹，`catch` 中 `return`                            |
| 表格分页点了不刷新数据               | 只改页码未监听 `@change` 回写状态          | `handleTableChange` 内回写 `current/pageSize` 后再请求           |
| 勾选或展开串到别的行                 | `row-key` 缺失或重复                       | 指定业务唯一字段作为 `row-key`                                   |
| Modal 关闭后仍是上次的数据           | 复用了表单实例未重置                       | `destroyOnClose` + 关闭时 `formRef.resetFields()`                |
| 弹窗写着 `visible` 没反应            | v4 已改为 `open`                           | 改用 `:open` 受控                                                |
| `message` 不跟随暗色主题、控制台告警 | 直接调静态方法，脱离上下文                 | 用 `App` 包裹根节点并从 `App.useApp()` 取                        |
| 页面样式重复或按钮变形               | 全量引入与按需引入并存                     | 只保留一种引入方式，检查 `importStyle` 配置                      |
| 暗色模式下弹层还是浅色               | 手改 CSS 变量或只改了外层 class            | 用 `theme.darkAlgorithm` 统一算法                                |

## 自检清单

- [ ] 只保留一种样式引入方式，图标按需具名导入
- [ ] 所有双向绑定使用 `v-model:value`（或对应的 `checked`/`activeKey`）
- [ ] 表单 `name` 与模型字段一致，`validate()` 已 `try/catch`
- [ ] 表格 `row-key` 唯一，服务端分页状态受控且 `@change` 回写
- [ ] `Modal`/`Drawer` 用 `:open`，关闭后重置表单
- [ ] `message`/`modal` 来自 `App.useApp()`，无静态方法告警
- [ ] 主题走 `theme.token`/`algorithm`，未覆盖 `.ant-*` 内部类
- [ ] 根节点已配置 `ConfigProvider` 的 `locale`，图标按钮有 `aria-label`
