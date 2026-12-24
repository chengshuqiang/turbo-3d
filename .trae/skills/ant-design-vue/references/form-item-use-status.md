---
skill: ant-design-vue
title: Form.Item.useStatus()
category: 组合式 API / Hooks
names: [Form.Item.useStatus()]
summary: 自研表单控件内读取所在 Form.Item 的校验状态与错误信息，用于样式适配与自定义错误展示。
---

# `Form.Item.useStatus()`

> 返回目录：[index.md](../index.md)

## 用途

让自定义输入控件感知自己被校验的结果（`error` / `warning` / `success`）与错误文案，从而同步边框颜色、图标与错误列表。它不返回 JSX，只返回响应式的状态对象。

## 何时使用 / 何时不用

- 用：封装自定义输入控件并希望外观与内置控件一致。
- 用：需要在控件内部展示错误（配合 `Form.ErrorList`）。
- 用：需要根据校验状态切换内部布局或提示。
- 不用：使用内置控件，`Form.Item` 已自动处理样式。
- 不用：只想看整体表单是否通过，用 `form.validate()` 的结果判断。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                            | 默认值或注意事项           |
| ------------------ | ------------------------------------- | -------------------------- |
| `status`           | `success` / `warning` / `error` / 空  | 响应式，随校验变化         |
| `errors`           | 错误文案数组                          | 可直接传 `Form.ErrorList`  |
| `warnings`         | 警告文案数组                          | 需在规则中配置 warningOnly |
| 调用位置           | 必须在 `Form.Item` 子树内的组件中调用 | 在外部调用拿不到状态       |
| 返回结构           | 具体字段以安装版本为准                | 升级前先查类型定义         |

## 使用规范

1. 在自定义控件的 `setup` 顶层调用，不要在事件回调或异步逻辑里调用。
2. 控件必须被 `a-form-item` 包裹且有 `name`，否则状态恒为空。
3. `status` 是响应式的，模板中直接用即可，不要手动 `watch` 再存副本。
4. 错误展示交给 `Form.ErrorList`，不要自己拼 `span` 加红色，主题切换会失效。
5. 使用本能力后，外层 `Form.Item` 不要再重复展示 `help`，避免双份错误。
6. 只有在确实需要自定义外观时才使用，普通控件引入它会增加不必要复杂度。

## 反例

```vue
<script setup lang="ts">
// 错误：在 Form.Item 外部调用，拿不到任何校验状态
import { Form } from 'ant-design-vue'
const { status } = Form.Item.useStatus()
</script>
```

## 示例

```vue
<script setup lang="ts">
import { defineComponent, h } from 'vue'
import { Form } from 'ant-design-vue'

// 自定义控件：跟随 Form.Item 的校验状态
const MyRate = defineComponent({
  props: { value: Number },
  setup(props, { emit }) {
    const { status } = Form.Item.useStatus()
    return () =>
      h('div', [
        h('input', {
          type: 'number',
          value: props.value,
          class: status.value === 'error' ? 'err' : '',
          onInput: (e: any) => emit('update:value', Number(e.target.value)),
        }),
      ])
  },
})
</script>
```
