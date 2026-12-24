---
skill: element-plus
title: Select
category: 组件实例方法
names: [Select, Input]
summary: 输入类实例方法：focus 聚焦、blur 触发校验、Select 读 selectedLabel 取展示文案
---

# `Select` / `Input`

> Element Plus（element-plus）· 分类：组件实例方法 · [返回目录](../index.md)

## 用途

通过实例方法控制输入类组件的焦点与取值展示：弹窗打开后自动聚焦输入框、收起时触发校验、从 `Select` 读取当前选中项的展示文案（用于列表回显或导出）。这些能力无法通过 `props` 完成。

## 何时使用 / 何时不用

- 用：弹窗打开后自动聚焦首个输入框，减少一次点击。
- 用：下拉选择后主动 `blur()`，让 `blur` 触发的校验立即生效。
- 用：需要在只读场景展示「选中项名称」而不是 ID（`selectedLabel`）。
- 用：需要在提交前清空输入框（`clear()`）。
- 不用：只是双向绑定值，用 `v-model` 即可，不需要实例方法。
- 不用：需要程序化设置焦点并选中文本，用原生 `select()` 方法而非 `focus()`。

## 关键 API

| 属性 / 事件 / 插槽            | 说明与取值             | 默认值或注意事项                                |
| ----------------------------- | ---------------------- | ----------------------------------------------- |
| `Input` `focus()`             | 聚焦输入框             | 必须在 DOM 挂载后（`nextTick` / `@opened`）调用 |
| `Input` `blur()`              | 失焦并触发 `blur` 校验 | 会触发 `FormItem` 的 `blur` 规则                |
| `Input` `select()`            | 选中输入框全部文本     | 仅输入框类有效                                  |
| `Input` `clear()`             | 清空值并触发 `clear`   | 等价于用户点清空按钮                            |
| `Select` `focus()` / `blur()` | 打开 / 关闭下拉并失焦  | `blur()` 触发校验                               |
| `Select` `selectedLabel`      | 当前选中项的展示文案   | 只读属性，多选场景以安装版本为准                |

## 使用规范

1. `focus()` 必须在 `nextTick()` 或弹窗 `@opened` 之后调用，元素未挂载时拿不到 DOM，静默失败。
2. 每次打开弹窗都要重新聚焦，不能在 `onMounted` 里只调一次。
3. `blur()` 会触发 `FormItem` 的 `blur` 校验；不需要校验就改用 `focus` 切换而非 `blur`。
4. `selectedLabel` 只能用于展示，提交给后端必须用 `v-model` 的值（ID），不要拿文案当业务值。
5. `clear()` 会触发 `clear` 事件与清空校验状态，业务若依赖「清空即查询」要注意事件联动。
6. 模板引用统一标 `ref<InputInstance>()` / `ref<SelectInstance>()`，避免 `any` 导致方法名写错也无人发现。

## 反例

```vue
<!-- 错误：在 onMounted 里聚焦弹窗内的输入框，此时弹窗还没渲染，focus 无效 -->
<script setup lang="ts">
onMounted(() => {
  inputRef.value?.focus()
})
</script>
```

## 示例

```vue
<script setup lang="ts">
import { nextTick, ref } from 'vue'
import type { InputInstance, SelectInstance } from 'element-plus'

const dialogVisible = ref(false)
const inputRef = ref<InputInstance>()
const selectRef = ref<SelectInstance>()
const keyword = ref('')
const cityId = ref('')

async function open() {
  dialogVisible.value = true
  await nextTick() // 等弹窗内容挂载
  inputRef.value?.focus()
}

// 选择后主动失焦，触发 blur 校验
function onCityChange() {
  selectRef.value?.blur()
  // selectedLabel 仅用于展示
  console.log('当前展示文案：', selectRef.value?.selectedLabel)
}
</script>

<template>
  <el-button @click="open">打开搜索</el-button>
  <el-dialog v-model="dialogVisible" title="搜索" width="420px">
    <el-input ref="inputRef" v-model="keyword" placeholder="请输入关键词" clearable />
    <el-select ref="selectRef" v-model="cityId" placeholder="选择城市" @change="onCityChange">
      <el-option label="杭州" value="hz" />
      <el-option label="南京" value="nj" />
    </el-select>
  </el-dialog>
</template>
```
