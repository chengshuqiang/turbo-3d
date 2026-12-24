---
skill: element-plus
title: Badge
category: 数据展示
names: [Badge]
summary: 数字或小红点角标，与图标组合时用 offset 微调，0 值显示需确认 show-zero
---

# `Badge`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

在图标、头像或文字的右上角叠加一个角标，用来提示未读数量、待办条数或「有新内容」。支持数字（超过 `max` 显示 `99+`）、纯红点（`is-dot`）两种形态，并可通过 `offset` 细微调整位置。

## 何时使用 / 何时不用

- 用：消息入口显示未读条数，超过阈值显示 `99+`。
- 用：导航图标上打红点表示有更新。
- 用：状态类小标记（如「新」）叠加在内容角落。
- 不用：需要在正文中表达状态语义（已支付 / 已发货），用 `Tag`。
- 不用：需要一行提示条，用 `Alert`。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                                            | 默认值或注意事项                 |
| ------------------ | ----------------------------------------------------- | -------------------------------- |
| `value`            | 角标数值或文本                                        | 数字超 `max` 显示 `{max}+`       |
| `max`              | 显示上限                                              | 默认 `99`                        |
| `is-dot`           | 只显示小红点                                          | 默认 `false`，此时忽略 `value`   |
| `hidden`           | 隐藏角标                                              | 默认 `false`，常绑 `count === 0` |
| `show-zero`        | `value` 为 0 时是否显示                               | 版本间存在差异，以安装版本为准   |
| `type`             | `primary` / `success` / `warning` / `danger` / `info` | 默认 `danger`                    |
| `offset`           | 位置微调 `[x, y]`                                     | 与图标组合时用它避免压住图形     |
| `#default`         | 承载角标的内容                                        | 一般放 `el-icon` 或 `el-avatar`  |

## 使用规范

1. 显示「未读数量」时必须设 `max`，否则消息上万会撑破布局。
2. `value` 为 `0` 时是否隐藏要明确：不确定版本行为时直接绑 `:hidden="count === 0"`，避免出现孤零零的 0。
3. 红点（`is-dot`）只表达「有内容」，不要再塞 `value`，语义重复。
4. 与图标组合时用 `:offset="[6, -2]"` 之类微调，禁止给内部 `.el-badge__content` 写定位覆盖。
5. 角标是补充信息，纯图标按钮仍必须有 `aria-label` 和 `Tooltip`，读屏用户读不到角标。
6. 数量变化时不要做夸张动画，频繁跳动的角标会干扰阅读。

## 反例

```vue
<!-- 错误：没有 max，未读数上万时角标横穿整个页面 -->
<el-badge :value="unreadCount">
  <el-icon><Bell /></el-icon>
</el-badge>
```

## 示例

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import { Bell } from '@element-plus/icons-vue'

const unread = ref(128)

// 明确控制 0 值隐藏，规避版本差异
const hidden = computed(() => unread.value === 0)
</script>

<template>
  <el-badge :value="unread" :max="99" :hidden="hidden" :offset="[6, -2]">
    <el-button :icon="Bell" circle aria-label="消息中心" />
  </el-badge>
</template>
```
