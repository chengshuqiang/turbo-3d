---
skill: element-plus
title: Checkbox
category: 表单（Form）
names: [Checkbox, CheckboxGroup]
summary: 多选控件，单值用 v-model，多值必须由 CheckboxGroup 管理同类型数组
---

# `Checkbox` / `CheckboxGroup`

> Element Plus（element-plus）· 分类：表单（Form） · [返回目录](../index.md)

## 用途

提供「勾选」交互：单个 `Checkbox` 表达一个布尔值（同意协议、记住我）；`CheckboxGroup` 管一组选项，`v-model` 是选中值数组，适合多选一份白名单。还支持 `indeterminate` 表达「部分选中」的表头全选态。

## 何时使用 / 何时不用

- 用：一次可选中 0~N 个选项（权限、标签、兴趣）。
- 用：表格表头的全选 / 半选（`indeterminate`）。
- 用：单个同意条款的布尔勾选。
- 不用：只能选一个，用 `Radio`；一组互斥但需要按钮样式，用 `RadioButton`。
- 不用：需要在开 / 关之间切换某个设置，用 `Switch` 语义更准确。

## 关键 API

| 属性 / 事件 / 插槽            | 说明与取值       | 默认值或注意事项                                  |
| ----------------------------- | ---------------- | ------------------------------------------------- |
| `v-model`（单个）             | 布尔值或自定义值 | 单独使用时绑定自己的字段                          |
| `value`                       | 该子项在组内的值 | 2.6+ 为 `value`，旧版本为 `label`，以安装版本为准 |
| `indeterminate`               | 半选态（横线）   | 仅视觉效果，需自行同步 `v-model`                  |
| `disabled`                    | 禁用             | 组上设置可整体禁用                                |
| `border`                      | 带边框样式       | 默认 `false`，表单密集区可开启                    |
| `CheckboxGroup` `v-model`     | 选中值数组       | 必须是数组，类型与子项 `value` 一致               |
| `CheckboxGroup` `min` / `max` | 选择数量限制     | 达到上限时其余项禁用                              |
| `@change`                     | 值变化回调       | 组回调返回数组，子项返回布尔                      |

## 使用规范

1. 多个选项必须由 `CheckboxGroup` 统一管理 `v-model`，不要给每个子项各绑一个 `v-model`。
2. 数组元素类型必须与子项 `value` 完全一致（数字与字符串不能混），否则勾选状态判断失败。
3. 表头全选必须用 `indeterminate` 表达半选，并在 `@change` 里同步整表选择状态，不能只改视觉。
4. 组内禁止混入文字说明或 `div` 做布局，需要分组时用多个 `CheckboxGroup`。
5. 校验规则用 `type: 'array'` 并配 `min`，`required` 对空数组的判定容易与预期不符。
6. 选项从接口加载时，先过滤掉已失效的值再赋值给 `v-model`，避免模型里残留不存在的选项。

## 反例

```vue
<!-- 错误：每个子项各自 v-model，组值永远是空数组，提交拿不到选择 -->
<el-checkbox-group v-model="checked">
  <el-checkbox v-model="a" label="阅读" />
  <el-checkbox v-model="b" label="写作" />
</el-checkbox-group>
```

## 示例

```vue
<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'

const formRef = ref<FormInstance>()
const form = reactive<{ scopes: string[] }>({ scopes: ['read'] })
const allScopes = [
  { value: 'read', label: '查看' },
  { value: 'write', label: '编辑' },
  { value: 'delete', label: '删除' },
]

// 表头全选态：全选 / 半选 / 未选
const isAll = computed(() => form.scopes.length === allScopes.length)
const isIndeterminate = computed(() => form.scopes.length > 0 && !isAll.value)

function toggleAll(checked: boolean) {
  form.scopes = checked ? allScopes.map((item) => item.value) : []
}

const rules: FormRules = {
  scopes: [
    { required: true, type: 'array', min: 1, message: '至少选择一项权限', trigger: 'change' },
  ],
}
</script>

<template>
  <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
    <el-form-item label="数据权限" prop="scopes">
      <el-checkbox :model-value="isAll" :indeterminate="isIndeterminate" @change="toggleAll"
        >全选</el-checkbox
      >
      <el-checkbox-group v-model="form.scopes">
        <el-checkbox v-for="item in allScopes" :key="item.value" :value="item.value">{{
          item.label
        }}</el-checkbox>
      </el-checkbox-group>
    </el-form-item>
  </el-form>
</template>
```
