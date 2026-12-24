---
skill: ant-design-vue
title: Switch
category: 数据录入 Data Entry
names: [Switch]
summary: 开关用 v-model:checked 绑定布尔，业务值映射用 checked-value 与 un-checked-value，失败要回滚。
---

# `Switch`

> 返回目录：[index.md](../index.md)

## 用途

在开启与关闭两种状态间即时切换，解决「改动立即生效」的设置项交互。视觉上是圆形滑动开关。

## 何时使用 / 何时不用

- 用：设置项立即生效的启用与禁用。
- 用：列表行内快速切换发布状态。
- 不用：需要点「保存」才生效的字段，改用 `Checkbox`。
- 不用：三个及以上互斥状态，改用 `Radio` 或 `Select`。

## 关键 API

| 属性 / 事件 / 插槽  | 说明与取值                     | 默认值或注意事项        |
| ------------------- | ------------------------------ | ----------------------- |
| `checked`           | 开关状态，配 `v-model:checked` | 不是 `value`            |
| `checkedValue`      | 开启时的业务值                 | 模板写 `checked-value`  |
| `unCheckedValue`    | 关闭时的业务值                 | 与 `checked-value` 成对 |
| `checkedChildren`   | 开启时内部文案                 | 文案要短                |
| `unCheckedChildren` | 关闭时内部文案                 | 也可用插槽              |
| `loading`           | 布尔，加载态                   | 请求期间必须开启        |

## 使用规范

1. 按需引入 `import { Switch } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 绑定属性是 `v-model:checked`，误用 `v-model:value` 会导致切换无效。
3. 业务值是字符串或数字时用 `checked-value` / `un-checked-value`，不要自写映射。
4. 请求失败必须把状态回滚，否则界面显示已生效但后端未更新。
5. 请求期间开启 `loading`，防止连续切换产生竞态。

## 反例

```vue
<!-- 错误：失败不回滚，且连续点击会产生竞态 -->
<a-switch v-model:checked="enabled" @change="save" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Switch, message } from 'ant-design-vue'

const enabled = ref(false)
const loading = ref(false)

const onChange = async (val: any) => {
  loading.value = true
  try {
    await fetch('/api/status', { method: 'POST', body: JSON.stringify({ enabled: val }) })
    message.success('已更新')
  } catch {
    // 失败回滚，保证界面与后端一致
    enabled.value = !val
    message.error('更新失败，请重试')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <a-switch
    v-model:checked="enabled"
    :loading="loading"
    checked-children="启用"
    un-checked-children="禁用"
    @change="onChange"
  />
</template>
```
