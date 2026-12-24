---
skill: element-plus
title: Collapse
category: 数据展示
names: [Collapse, CollapseItem]
summary: 折叠面板，v-model 为 name 数组，手风琴模式下改为单个值，name 必须唯一
---

# `Collapse` / `CollapseItem`

> Element Plus（element-plus）· 分类：数据展示 · [返回目录](../index.md)

## 用途

把多块内容折叠成可点开的标题行，默认只露出标题，点击展开详细内容。用于 FAQ、高级筛选、次要配置分组，让首屏信息密度可控。

## 何时使用 / 何时不用

- 用：表单里的「高级选项 / 更多设置」，默认收起减少干扰。
- 用：FAQ、帮助说明，用户按需展开。
- 用：需要同时只展开一项的手风琴效果（`accordion`）。
- 不用：内容都同等重要且需要同时对照，用 `Card` 直接平铺。
- 不用：切换的是并列视图（同一份数据的不同切面），用 `Tabs`。

## 关键 API

| 属性 / 事件 / 插槽        | 说明与取值                 | 默认值或注意事项                 |
| ------------------------- | -------------------------- | -------------------------------- |
| `v-model`                 | 展开项的 `name` 数组       | `accordion` 模式时为单个值       |
| `accordion`               | 手风琴模式，只允许展开一个 | 默认 `false`                     |
| `@change`                 | 展开项变化 `(activeNames)` | 需要按需加载内容时使用           |
| `CollapseItem` `name`     | 该项唯一标识               | 必填且唯一，重复会同时展开多项   |
| `CollapseItem` `title`    | 标题文案                   | 也可用 `#title` 插槽放自定义头部 |
| `CollapseItem` `disabled` | 禁用该项                   | 不可展开，用于无权限项           |
| `#default`（Item）        | 展开后的内容               | 内容较重时配合 `@change` 懒加载  |

## 使用规范

1. 每项 `name` 必须唯一，重复会让一次点击展开多个面板，且 `v-model` 值与预期不符。
2. 明确 `accordion` 模式的模型类型差异：手风琴绑单值，普通模式绑数组，切换模式要同步改初始值。
3. 内容很重（图表、大表格）时不要在收起状态下渲染，按 `@change` 懒加载，避免首屏白屏。
4. `#title` 内的操作按钮要 `@click.stop`，否则点按钮会连带切换展开状态。
5. 默认展开项要克制，只展开与当前任务直接相关的一项，全部展开等于没折叠。
6. 折叠是纯前端交互，不要用它隐藏必须让用户看到的合规提示或错误信息。

## 反例

```vue
<!-- 错误：name 重复，点开「高级设置」会同时展开「基础信息」；且按钮没阻止冒泡 -->
<el-collapse v-model="active">
  <el-collapse-item title="基础信息" name="1">...</el-collapse-item>
  <el-collapse-item title="高级设置" name="1">
    <template #title>高级设置 <el-button link @click="reset">重置</el-button></template>
  </el-collapse-item>
</el-collapse>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

// 普通模式：数组；手风琴模式请改绑字符串
const active = ref<string[]>(['basic'])
const advancedLoaded = ref(false)

function onLazyLoad(names: string[]) {
  if (names.includes('advanced') && !advancedLoaded.value) {
    advancedLoaded.value = true
    // 真实项目：仅首次展开时加载高级设置数据
  }
}
</script>

<template>
  <el-collapse v-model="active" @change="onLazyLoad">
    <el-collapse-item title="基础信息" name="basic">
      <p>名称、分类、负责人</p>
    </el-collapse-item>
    <el-collapse-item title="高级设置" name="advanced">
      <template #title>
        <span>高级设置</span>
        <!-- 阻止冒泡，避免点重置时收起面板 -->
        <el-button link type="primary" @click.stop="active = []">全部收起</el-button>
      </template>
      <div v-if="advancedLoaded">重试次数、超时时间</div>
      <el-skeleton v-else :rows="2" animated />
    </el-collapse-item>
  </el-collapse>
</template>
```
