---
skill: element-plus
title: Drawer
category: 反馈
names: [Drawer]
summary: 侧滑面板，适合纵向长表单与详情，size 按内容宽度定，重置逻辑放 @closed
---

# `Drawer`

> Element Plus（element-plus）· 分类：反馈 · [返回目录](../index.md)

## 用途

从屏幕边缘滑出的一块面板，覆盖部分页面并保留背景上下文。相比 `Dialog` 有更高的纵向空间，适合字段多、需要滚动的表单或较长的详情信息。

## 何时使用 / 何时不用

- 用：字段超过 15 个、需要分组滚动的编辑表单。
- 用：从列表右侧展开某行详情，用户仍能扫到列表。
- 用：设置类面板，需要较宽空间放说明与预览。
- 不用：只需要一句确认或一段短提示，用 `ElMessageBox` / `Dialog`。
- 不用：内容需要长时间多任务处理，应独立成路由页面。

## 关键 API

| 属性 / 事件 / 插槽     | 说明与取值                    | 默认值或注意事项                  |
| ---------------------- | ----------------------------- | --------------------------------- |
| `v-model`              | 控制显隐                      | 必写；`before-close` 可拦截       |
| `direction`            | `rtl` / `ltr` / `ttb` / `btt` | 默认 `rtl`，按业务显式声明        |
| `size`                 | 宽度或高度（`30%` / `480px`） | 默认 `30%`；表单建议 480~640px    |
| `with-header`          | 是否渲染头部                  | 默认 `true`，关闭后需自建关闭按钮 |
| `close-on-click-modal` | 点击遮罩关闭                  | 默认 `true`，表单场景设 `false`   |
| `destroy-on-close`     | 关闭后销毁内容                | 默认 `false`，表单建议开启        |
| `before-close`         | 关闭前拦截 `(done)`           | 未保存时在此二次确认              |
| `@closed`              | 关闭动画结束后触发            | 重置表单、清空校验的正确时机      |

## 使用规范

1. `direction` 必须显式声明，默认值在版本间有过调整，依赖默认容易在升级后变向。
2. `size` 用固定像素更可控；用百分比时在超宽屏会过宽，建议 `min(640px, 90vw)`。
3. 表单类 Drawer 必须 `destroy-on-close` + `@closed` 重置；沿用 `@close` 会看到内容被清空的过程。
4. 内容区高度有限，长表单必须让内容区可滚动，而不是让整个 Drawer 滚动（头部与按钮要常驻）。
5. `with-header` 设为 `false` 时必须自行提供可聚焦的关闭按钮，否则键盘用户无法退出。
6. 与 `Dialog` 一样禁止复用同一实例切换不同业务内容，脏数据会串到下一个表单。

## 反例

```vue
<!-- 错误：未声明 direction，表单可点遮罩关闭，且沿用 @close 重置 -->
<el-drawer v-model="visible" title="编辑" @close="resetForm">
  <el-form ref="formRef" :model="form">...</el-form>
</el-drawer>
```

## 示例

```vue
<script setup lang="ts">
import { reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'

const visible = ref(false)
const formRef = ref<FormInstance>()
const form = reactive({ name: '', remark: '' })
const rules: FormRules = { name: [{ required: true, message: '请输入名称', trigger: 'blur' }] }

function open() {
  visible.value = true
}

// 动画结束后复位，避免闪动
function onClosed() {
  formRef.value?.resetFields()
}
</script>

<template>
  <el-button @click="open">编辑资料</el-button>

  <el-drawer
    v-model="visible"
    title="编辑资料"
    direction="rtl"
    size="560px"
    :close-on-click-modal="false"
    destroy-on-close
    @closed="onClosed"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-width="88px">
      <el-form-item label="名称" prop="name">
        <el-input v-model="form.name" clearable />
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input v-model="form.remark" type="textarea" :rows="6" maxlength="200" show-word-limit />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" @click="visible = false">保存</el-button>
    </template>
  </el-drawer>
</template>
```
