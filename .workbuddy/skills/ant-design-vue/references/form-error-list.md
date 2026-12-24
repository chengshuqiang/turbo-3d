---
skill: ant-design-vue
title: Form.ErrorList
category: 数据录入 Data Entry
names: [Form.ErrorList]
summary: 自研输入控件内渲染校验错误，接收 errors 数组，与 Form.Item.useStatus 搭配替代默认错误展示。
---

# `Form.ErrorList`

> 返回目录：[index.md](../index.md)

## 用途

在自定义表单控件内部按组件统一样式渲染校验错误信息，解决自研控件无法复用 `Form.Item` 默认错误文案样式的问题。视觉上是一行或多行红色小字。

## 何时使用 / 何时不用

- 用：封装富文本、上传、自定义组合控件并需要标准错误样式。
- 用：错误信息需要显示在控件内部而非下方时。
- 用：一个控件对应多个字段，需要合并展示错误。
- 不用：普通 `a-input` 等原生控件，`Form.Item` 已自带错误展示。
- 不用：只是全局提示校验失败，改用 `Alert` 或 `message`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值               | 默认值或注意事项                 |
| ------------------ | ------------------------ | -------------------------------- |
| `errors`           | 字符串数组，错误信息列表 | 通常来自 `Form.Item.useStatus()` |
| 渲染位置           | 由使用者决定             | 建议紧贴控件下方                 |
| 样式               | 继承表单错误文字样式     | 不要自定义颜色，保持主题一致     |
| 空数组             | 不渲染任何内容           | 无需额外判空                     |

## 使用规范

1. 按需引入 `import Form from 'ant-design-vue'` 后使用 `Form.ErrorList`，或全量注册，二选一。
2. `errors` 直接用 `Form.Item.useStatus()` 返回的 `errors`，不要自己拼字符串。
3. 只在自研控件内部使用，标准控件交给 `Form.Item` 的 `help` 与默认逻辑。
4. 控件内部使用后，外层 `a-form-item` 要设 `:help="null"` 或 `no-style`，否则错误出现两次。
5. 错误文案统一来自 `rules` 的 `message`，不要在组件里二次改写。
6. 字段无法聚焦时（如上传组件）配合 `scrollToField` 让人能找到出错位置。

## 反例

```vue
<!-- 错误：外层 Form.Item 仍在展示错误，组件内又渲染一次 -->
<a-form-item name="rich" :rules="rules">
  <MyRichText v-model:value="model.rich" />
</a-form-item>
<!-- MyRichText 内部同样用了 ErrorList，页面出现两条相同错误 -->
```

## 示例

```vue
<script setup lang="ts">
import { defineComponent, h } from 'vue'
import { Form } from 'ant-design-vue'

// 自研控件：读取校验状态并渲染标准错误
const MyInput = defineComponent({
  props: { value: String },
  setup(props, { emit }) {
    const { status, errors } = Form.Item.useStatus()
    return () =>
      h('div', { class: status.value === 'error' ? 'is-error' : '' }, [
        h('input', {
          value: props.value,
          onInput: (e: any) => emit('update:value', e.target.value),
        }),
        h(Form.ErrorList, { errors: errors.value }),
      ])
  },
})
</script>
```
