---
skill: element-plus
title: Radio
category: 表单（Form）
names: [Radio, RadioGroup]
summary: 单选控件，子项用 value 作为值（旧版为 label），默认值必须落在选项集合内
---

# `Radio` / `RadioGroup`

> Element Plus（element-plus）· 分类：表单（Form） · [返回目录](../index.md)

## 用途

在一组互斥选项中只能选择一个。`RadioGroup` 统一管理 `v-model` 与禁用、尺寸，`Radio` 负责单个选项的外观与值。是「性别」「状态」「支付方式」这类有限单选的默认方案。

## 何时使用 / 何时不用

- 用：2~5 个互斥选项，全部平铺展示以便用户对比。
- 用：选项需要配说明文字（`#default` 里可以放两行描述）。
- 用：布尔型业务字段但语义比开关更明确（是 / 否）。
- 不用：选项超过 5 个或需要搜索，改用 `Select`。
- 不用：只有开 / 关两种状态且即时生效，用 `Switch`。

## 关键 API

| 属性 / 事件 / 插槽     | 说明与取值         | 默认值或注意事项                                  |
| ---------------------- | ------------------ | ------------------------------------------------- |
| `value`（Radio）       | 该选项的值         | 2.6+ 为 `value`，旧版本为 `label`；项目内只用一种 |
| `disabled`             | 禁用               | 组上也可整体禁用                                  |
| `border`               | 带边框样式         | 默认 `false`，选项带说明时开启更清晰              |
| `RadioGroup` `v-model` | 当前选中值         | 必须与某个子项 `value` 完全一致                   |
| `RadioGroup` `@change` | 选中变化 `(value)` | 切换后需要联动请求时使用                          |
| `RadioGroup` `size`    | 统一尺寸           | 在组上设置                                        |
| `#default`             | 选项文案           | 可放主文案 + 次要说明两段                         |

## 使用规范

1. 子项的值统一用 `value`，禁止同一项目里既用 `label` 又用 `value`，升级后会取错值。
2. 所有 `Radio` 必须放在同一个 `RadioGroup` 内，`v-model` 只写在组上，子项不要再绑。
3. 默认值必须存在于选项集合中（或为 `undefined` 表示未选），否则渲染无高亮且校验语义混乱。
4. 值类型必须与 `v-model` 一致，数字 `1` 与字符串 `'1'` 不会匹配。
5. 选项需要跨行展示时按行拆成多个 `RadioGroup` 之外的布局容器，但 `v-model` 仍需唯一来源。
6. 需要「未选择」合法时用 `undefined` 而非空字符串，避免后端区分不出「未填」与「填了空」。

## 反例

```vue
<!-- 错误：数字 1 与字符串 '1' 不匹配，且子项各自绑 v-model，互斥失效 -->
<el-radio-group v-model="status">
  <el-radio v-model="status" :value="1">启用</el-radio>
  <el-radio v-model="status" value="1">停用</el-radio>
</el-radio-group>
```

## 示例

```vue
<script setup lang="ts">
import { reactive } from 'vue'
import type { FormRules } from 'element-plus'

type PayType = 'alipay' | 'wechat' | 'bank'
const form = reactive<{ payType: PayType }>({ payType: 'alipay' })

const options: { value: PayType; label: string; desc: string }[] = [
  { value: 'alipay', label: '支付宝', desc: '实时到账' },
  { value: 'wechat', label: '微信支付', desc: '实时到账' },
  { value: 'bank', label: '银行转账', desc: '1~2 个工作日' },
]

const rules: FormRules = {
  payType: [{ required: true, message: '请选择支付方式', trigger: 'change' }],
}
</script>

<template>
  <el-form :model="form" :rules="rules" label-width="88px">
    <el-form-item label="支付方式" prop="payType">
      <el-radio-group v-model="form.payType">
        <el-radio v-for="item in options" :key="item.value" :value="item.value" border>
          {{ item.label }}
          <span class="desc">{{ item.desc }}</span>
        </el-radio>
      </el-radio-group>
    </el-form-item>
  </el-form>
</template>
```
