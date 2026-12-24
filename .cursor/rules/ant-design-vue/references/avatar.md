---
skill: ant-design-vue
title: Avatar
category: 数据展示 Data Display
names: [Avatar]
summary: 用户或对象头像组件，用 src 加载图片，失败时在 @error 回退到姓名首字母，shape 与 size 全站统一。
---

# `Avatar`

> 返回目录：[index.md](../index.md)

## 用途

在列表、评论、导航栏等位置以图形方式代表一个用户或实体，节省文本空间并提升辨识度。视觉上是圆形或方形的小色块，支持图片、图标、文字三种内容形态。

## 何时使用 / 何时不用

- 用：表格、评论列表中标识操作人或作者。
- 用：页头右上角的当前登录用户入口。
- 用：群组成员簇，配合 `Avatar.Group` 折叠展示。
- 不用：只表达状态或数量，改用 `Badge`。
- 不用：需要展示大尺寸人物照片（如名片），直接用 `Image` 更清晰。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                           | 默认值或注意事项                     |
| ------------------ | ------------------------------------ | ------------------------------------ |
| `src`              | 图片地址                             | 加载失败需配合 `@error` 兜底         |
| `size`             | `large` / `small` / `default` / 数字 | 默认 `default`，全站尺寸需统一       |
| `shape`            | `circle` / `square`                  | 默认 `circle`，组织头像常用 `square` |
| `icon`             | 图标组件                             | 与 `src` 互斥，优先级以安装版本为准  |
| `alt`              | 图片替代文本                         | 填用户姓名，保证可访问性             |
| `@error`           | 图片加载失败回调                     | 返回 `false` 可阻止默认回退          |
| `#icon`            | 图标插槽                             | 需要自定义图标时使用                 |

## 使用规范

1. 按需引入 `import { Avatar } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 图片头像必须写 `alt`（一般填姓名），否则读屏软件只读出「图片」。
3. 用 `@error` 回退到姓名首字母，不要放任浏览器显示破图。
4. 文字头像只放 1~2 个字符（中文取姓，英文取首字母），过长会被裁切。
5. `size` 统一走常量或主题变量，不要在模板里散写像素值。
6. 列表中的头像数量多时要开启懒加载或使用占位色块，避免批量请求拖慢首屏。

## 反例

```vue
<!-- 错误：无 alt、无失败兜底，尺寸随手写死 -->
<a-avatar :src="user.avatar" :size="37" />
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { Avatar } from 'ant-design-vue'

const user = ref({ name: '张三', avatar: 'https://example.com/a.png' })
const failed = ref(false)

// 加载失败后回退到姓名首字
const onError = () => {
  failed.value = true
}
</script>

<template>
  <a-avatar
    :size="40"
    shape="circle"
    :src="failed ? undefined : user.avatar"
    :alt="user.name"
    @error="onError"
  >
    {{ user.name.slice(0, 1) }}
  </a-avatar>
</template>
```
