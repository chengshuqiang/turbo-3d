---
skill: ant-design-vue
title: Collapse
category: 数据展示 Data Display
names: [Collapse]
summary: 折叠面板用 v-model:activeKey 受控，手风琴模式 accordion 下 key 为字符串，面板内容按需懒渲染。
---

# `Collapse`

> 返回目录：[index.md](../index.md)

## 用途

把多组内容收进可展开的面板，降低页面纵向长度，解决信息分组与按需查看的问题。视觉上是一列带箭头的标题条，展开后显示内容区。

## 何时使用 / 何时不用

- 用：高级筛选、帮助说明等次要内容需要折叠。
- 用：表单项很多，按业务分组收纳。
- 用：需要手风琴式一次只展开一个分组，用 `accordion`。
- 不用：内容需要同时对比查看，展开收起会增加操作成本。
- 不用：本身就是导航跳转，改用 `Menu` 或 `Tabs`。

## 关键 API

| 属性 / 事件 / 插槽   | 说明与取值                             | 默认值或注意事项                |
| -------------------- | -------------------------------------- | ------------------------------- |
| `activeKey`          | 展开的面板 key，配 `v-model:activeKey` | 多开为数组，手风琴为字符串      |
| `accordion`          | 布尔，手风琴模式                       | 开启后 `activeKey` 必须是字符串 |
| `bordered`           | 布尔，显示边框                         | `ghost` 时无效                  |
| `ghost`              | 布尔，透明背景                         | 嵌套在其他容器时使用            |
| `expandIconPosition` | `start` / `end`                        | 模板写 `expand-icon-position`   |
| `@change`            | 展开项变化                             | 参数类型随模式变化              |

## 使用规范

1. 按需引入 `import { Collapse } from 'ant-design-vue'`，或入口全量注册，二选一。
2. `activeKey` 的类型必须与模式匹配：`accordion` 用字符串，多开用数组，混用会全部收起。
3. 面板用 `:items` 或 `Collapse.Panel`，同一处只选一种写法，避免 key 冲突。
4. 面板内容较重（图表、富文本）时加 `force-render` 或懒加载，防止首屏渲染全部内容。
5. 折叠状态需要跨路由保留时，把 `activeKey` 存到父级或本地缓存，不要依赖组件内部状态。
6. 标题栏要整行可点，图标仅作视觉提示，保证移动端点击热区足够。
7. 表单内的折叠面板不要包裹 `a-form-item`，`name` 必须落在具体字段上。

## 反例

```vue
<!-- 错误：手风琴模式却绑数组，展开立刻被收起 -->
<a-collapse accordion v-model:activeKey="['1', '2']">
  <a-collapse-panel key="1" header="分组一" />
</a-collapse>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Collapse } from 'ant-design-vue'

// 手风琴模式：activeKey 为字符串
const active = ref('base')
const items = [
  { key: 'base', header: '基础设置', content: '基础配置内容' },
  { key: 'adv', header: '高级设置', content: '高级配置内容' },
]
</script>

<template>
  <a-collapse v-model:activeKey="active" accordion>
    <a-collapse-panel v-for="it in items" :key="it.key" :header="it.header">
      {{ it.content }}
    </a-collapse-panel>
  </a-collapse>
</template>
```
