---
skill: ant-design-vue
title: Empty
category: 数据展示 Data Display
names: [Empty]
summary: 数据为空时的占位提示，列表用默认图文，小区域用 image="simple"，并给出创建或重试入口。
---

# `Empty`

> 返回目录：[index.md](../index.md)

## 用途

在数据为空时给出明确的占位说明，避免用户面对一片空白以为页面出错。视觉上是灰色插画加一行说明文字，可附加操作按钮。

## 何时使用 / 何时不用

- 用：表格、列表查询结果为 0 条。
- 用：筛选条件下无匹配数据，需要提示放宽条件。
- 用：首次使用的引导态（无数据但有创建入口）。
- 不用：加载中，改用 `Skeleton` 或 `Spin`。
- 不用：请求失败，改用 `Result` 的 `status="error"` 并提供重试。

## 关键 API

| 属性 / 事件 / 插槽 | 说明与取值                      | 默认值或注意事项                  |
| ------------------ | ------------------------------- | --------------------------------- |
| `image`            | `default` / `simple` 或图片地址 | 默认 `default`，紧凑区用 `simple` |
| `description`      | 说明文字                        | 也可用 `#description` 插槽        |
| `imageStyle`       | 图片内联样式                    | 控制尺寸与间距                    |
| `#default`         | 底部操作区                      | 放「新建」「清空筛选」按钮        |
| `#image`           | 自定义插画                      | 需要品牌化插画时使用              |

## 使用规范

1. 按需引入 `import { Empty } from 'ant-design-vue'`，或入口全量注册，二选一。
2. 区分「无数据」与「无匹配结果」两种文案，后者要给出清空筛选的按钮。
3. 表格空态通过 `Table` 的 `#emptyText` 插槽承接，不要在外层再叠一个 `Empty`。
4. 紧凑区域（下拉、卡片内）用 `image="simple"`，默认插画在小容器里会溢出。
5. 空态里至少给一个可执行的下一步操作，纯说明文案帮助有限。
6. 首次使用与查询为空的文案要区分布尔状态，不要复用同一句话。

## 反例

```vue
<!-- 错误：没有区分首次为空与筛选无结果，也没有任何操作入口 -->
<a-empty description="暂无数据" />
```

## 示例

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import { Empty } from 'ant-design-vue'

const list = ref<any[]>([])
const keyword = ref('')
// 区分「无数据」与「无匹配结果」
const desc = computed(() => (keyword.value ? '没有符合条件的记录' : '还没有创建任何记录'))
</script>

<template>
  <a-empty :image="keyword ? 'simple' : 'default'" :description="desc">
    <a-button v-if="keyword" @click="keyword = ''">清空筛选</a-button>
    <a-button v-else type="primary">新建记录</a-button>
  </a-empty>
</template>
```
