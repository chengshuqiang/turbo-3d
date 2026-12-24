---
name: element-plus
title: Element Plus
package: element-plus
version: 2.x
description: Element Plus 开发规范与组件用法：基础/布局/配置、表单、数据展示、导航、反馈各分类组件的适用场景、关键 props 与禁止写法，服务式 API（ElMessage/ElMessageBox/ElNotification/ElLoading）、v-loading 与 v-infinite-scroll 指令、Form/Table/Tree/Upload/Select 实例方法、内部组合式工具、主题 CSS 变量与 ConfigProvider 国际化。当项目依赖 element-plus、模板出现 el-* 组件，或需要 Vue 3 桌面端组件库的选型、表单校验、表格分页、弹窗确认与主题定制规范时使用。
tags: [vue3, ui, admin, form, components]
docs: https://element-plus.org/zh-CN/component/overview.html
---

# Element Plus 开发规范

## 适用场景

- 项目已依赖 `element-plus`，模板里出现 `el-*` 组件，需要判断写法是否合规。
- 需要确定某类需求该用哪个组件：表单校验、服务端分页表格、树选择、文件上传、确认弹窗。
- 需要正确使用服务式 API（`ElMessage`/`ElMessageBox`/`ElNotification`/`ElLoading`）与 `v-loading`、`v-infinite-scroll` 指令。
- 需要定制主题、切换暗色、配置国际化，或用按需引入减小产物体积。
- 需要清理实例方法（表格勾选、树节点、表单重置）导致的状态残留。

## 使用流程

1. 先确认项目安装的包与主版本（查 `package.json` 与 lock 文件），不同大版本的 API 不通用。
2. 在本 skill 的 [index.md](index.md) 按业务意图锁定条目，再打开对应的 `references/<file>.md`，不要一次性读全部。
3. 按该条目的"关键 API / 使用规范"写代码；属性名、事件名、导出名以安装版本的官方文档为准，不凭记忆补参数。
4. 完成后逐条对照本文件"自检清单"，并跑项目自身的类型检查、Lint 与构建。

## 通用规范

1. **引入方式**：全量 `app.use(ElementPlus)` 与按需 `unplugin-vue-components` + `ElementPlusResolver` 只能二选一；按需模式下服务式 API 需额外 `import 'element-plus/es/components/message/style/css'`。
2. **命名**：脚本导入用 `El` 前缀（`ElMessage`、`FormInstance`），模板统一小写连字符；业务组件不要以 `el-` 开头，避免与库内组件冲突。
3. **类型**：模板引用必须标注实例类型，`const formRef = ref<FormInstance>()`、`const tableRef = ref<TableInstance>()`，禁止 `ref<any>`。
4. **状态**：请求的 `loading` 必须在 `finally` 中复位；按钮异步操作绑 `:loading`，避免重复提交；空态交给 `#empty` 插槽。
5. **错误处理**：`form.validate()` 与 `ElMessageBox.confirm()` 失败即 reject，必须 `try/catch`，`catch` 里静默 `return`，不要 `catch` 后继续发请求。
6. **表单一致性**：`el-form :model`、`el-form-item prop`、控件 `v-model` 三者字段名必须完全一致；动态必填在 `rules` 里用 validator 按条件判断，而不是靠 `v-if` 删掉表单项。
7. **表格约定**：`row-key` 必填且业务唯一；服务端分页用受控 `:current-page`/`:page-size`/`:total`（或 `v-model` 绑定），分页事件里回写参数再请求；列宽优先 `min-width` 而非固定 `width`。
8. **性能**：超过 1000 行改用 `TableV2`（虚拟滚动），超长下拉改用 `SelectV2`，大表单分步渲染；表格 `#default` 插槽内禁止做重计算。
9. **主题**：只改 CSS 变量（`--el-color-primary`、`--el-border-radius-base`）或用 `ConfigProvider`；禁止覆盖 `.el-*` 内部类；暗色通过 `html.dark` 切换。
10. **国际化与可访问性**：根节点包 `<el-config-provider :locale="zhCn">`（`zhCn` 来自 `element-plus/es/locale/lang/zh-cn`）；纯图标按钮必须补 `aria-label`。

## 组件 / API 目录

共 101 个条目，已拆分为 `references/` 下的单文件：**先读 [index.md](index.md) 选型，再按需打开对应文件**，不要一次性读取全部。

| 分类                             | 条目数 |
| -------------------------------- | ------ |
| 基础 / 布局 / 配置               | 12     |
| 表单（Form）                     | 23     |
| 数据展示                         | 25     |
| 导航                             | 12     |
| 反馈                             | 11     |
| 指令与服务式 API                 | 6      |
| 组件实例方法                     | 6      |
| 组合式工具（内部导出，谨慎使用） | 6      |

完整清单与文件映射见 [index.md](index.md)。

## 代码模板

```vue
<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { FormInstance, FormRules, TableInstance } from 'element-plus'
import { ElMessage, ElMessageBox } from 'element-plus'

const formRef = ref<FormInstance>() // 模板引用必须标注实例类型
const tableRef = ref<TableInstance>()
const loading = ref(false)
const rows = ref<Order[]>([]) // Order 来自模块 type.ts，不在 .vue 里重复定义
const total = ref(0)
const query = reactive({ keyword: '', page: 1, size: 20 })
const rules: FormRules = { keyword: [{ required: true, message: '请输入关键词', trigger: 'blur' }] }

async function fetchList() {
  loading.value = true
  try {
    const { items, count } = await api.listOrders(query) // 分页参数受控于 query
    rows.value = items
    total.value = count
  } finally {
    loading.value = false // 必须 finally，否则异常后永远转圈
  }
}

async function submit() {
  try {
    await formRef.value?.validate()
  } catch {
    return
  } // 校验失败即 reject，直接返回
  await api.create({ ...query })
  ElMessage.success('创建成功')
  tableRef.value?.clearSelection() // 刷新前清理旧勾选
  await fetchList()
}

async function remove(id: string) {
  try {
    await ElMessageBox.confirm('确认删除？删除后不可恢复', '提示', { type: 'warning' })
  } catch {
    return // 取消与右上角关闭都会 reject，必须捕获后直接返回
  }
  try {
    await api.remove(id)
    ElMessage.success('已删除')
    query.page = 1 // 删除后回到第一页重查，避免当前页被删空
    await fetchList()
  } catch (error) {
    ElMessage.error((error as Error).message) // 请求失败要给出可见反馈
  }
}

function handlePaginationChange(page: number, size: number) {
  query.page = size === query.size ? page : 1 // 改页大小回第一页，避免页码越界
  query.size = size
  fetchList()
}
</script>

<template>
  <el-form ref="formRef" :model="query" :rules="rules" label-width="96px">
    <el-form-item label="关键词" prop="keyword"
      ><el-input v-model="query.keyword" clearable
    /></el-form-item>
  </el-form>
  <el-table ref="tableRef" v-loading="loading" :data="rows" row-key="id" border>
    <el-table-column type="selection" width="48" />
    <el-table-column prop="id" label="订单号" min-width="160" />
    <el-table-column label="操作" width="120" fixed="right">
      <template #default="{ row }"
        ><el-button link type="danger" @click="remove(row.id)">删除</el-button></template
      >
    </el-table-column>
  </el-table>
  <el-pagination
    :current-page="query.page"
    :page-size="query.size"
    :total="total"
    layout="total, sizes, prev, pager, next"
    @change="handlePaginationChange"
  />
</template>
```

## 常见错误对照

| 现象                         | 根因                                               | 正确做法                                                          |
| ---------------------------- | -------------------------------------------------- | ----------------------------------------------------------------- |
| 组件渲染成裸 HTML、没有样式  | 只装了包，按需插件没配，或服务式 API 没引样式      | 全量引入或配 `ElementPlusResolver`，服务式 API 额外引 `style/css` |
| 表单校验永远通过             | `el-form-item` 的 `prop` 与 `v-model` 字段名不一致 | 保持 `prop` 等于字段路径，嵌套字段写 `a.b`                        |
| 提交按钮点了报未捕获异常     | `validate()` 校验失败是 reject                     | `try/catch` 包裹，`catch` 里 `return`                             |
| 删除按钮点「取消」控制台报错 | `ElMessageBox.confirm` 取消时 reject               | `try/catch` 或 `.catch(() => {})`                                 |
| 表格勾选串行到新数据         | 数据刷新后没清理旧 selection                       | 刷新前 `clearSelection()`，并确保 `row-key` 唯一                  |
| 弹窗二次打开还是上次的数据   | 复用了表单实例且未重置                             | `destroy-on-close` + `@closed` 里 `resetFields()`                 |
| 页面永久白色遮罩             | `ElLoading.service()` 未 `close()`                 | `try/finally` 关闭实例                                            |
| 深色主题下部分组件错乱       | 手动覆盖 `.el-*` 内部类                            | 改用 CSS 变量 + `html.dark`                                       |
| 进度条一直显示 0%            | `percentage` 传了 0~1 小数                         | 传 0~100 的整数                                                   |

## 自检清单

- [ ] 只用了全量或按需中的一种引入方式，服务式 API 样式已单独引入
- [ ] 所有模板引用都标注了 `FormInstance`/`TableInstance` 等类型
- [ ] 表单 `prop` 与字段同名，提交前 `await validate()` 且已 `catch`
- [ ] 请求 loading 在 `finally` 复位，按钮异步操作有 `:loading`
- [ ] 表格 `row-key` 唯一，服务端分页受控，刷新前清理勾选
- [ ] 弹窗表单 `destroy-on-close` + `@closed` 重置
- [ ] 主题只改 CSS 变量或 `ConfigProvider`，未覆盖 `.el-*` 内部类
- [ ] 大数据量场景已切换到 `TableV2`/`SelectV2` 或分页
