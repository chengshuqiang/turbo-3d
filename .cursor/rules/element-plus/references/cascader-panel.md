---
skill: element-plus
title: CascaderPanel
category: 表单（Form）
names: [CascaderPanel]
summary: 只有级联面板没有输入框，需自行控制浮层与展示，普通表单请用 Cascader
---

# `CascaderPanel`

> Element Plus（element-plus）· 分类：表单（Form） · [返回目录](../index.md)

## 用途

级联选择器去掉输入框后的纯面板部分，直接展示「省 / 市 / 区」这样一列列可点击的层级列表。它供需要把面板固定在页面中（比如侧边筛选、地址选择区）的场景使用，`v-model` 语义与 `Cascader` 完全一致。

## 何时使用 / 何时不用

- 用：面板需要常驻在页面里（如左栏地区筛选），不希望在浮层里操作。
- 用：自己用 `Popover` / `Dialog` 包裹面板实现特殊交互。
- 用：需要在面板外用自定义头部与已选结果展示。
- 不用：普通表单的级联选择，直接用 `Cascader`，它自带输入框、清空与校验联动。
- 不用：层级只有一层，用 `Select`；需要多选扁平项，用 `Checkbox` 组。

## 关键 API

| 属性 / 事件 / 插槽    | 说明与取值                      | 默认值或注意事项                                                   |
| --------------------- | ------------------------------- | ------------------------------------------------------------------ |
| `v-model`             | 选中路径值数组                  | 与 `Cascader` 相同，受 `props.emitPath` 影响                       |
| `options`             | 级联数据源                      | 每项需含 `value` / `label` / `children`（字段可通过 `props` 映射） |
| `props`               | 字段映射与行为配置对象          | 常用 `value` / `label` / `children` / `multiple` / `checkStrictly` |
| `props.checkStrictly` | 是否允许选中任意层级            | 默认 `false`，只能选叶子节点                                       |
| `props.multiple`      | 是否多选                        | 默认 `false`，多选时值为二维数组                                   |
| `@change`             | 选中值变化 `(value)`            | 需要在外部同步展示时使用                                           |
| `@expand-change`      | 展开层级变化                    | 可用于懒加载下一级数据                                             |
| `#default`            | 自定义节点内容 `{ node, data }` | 面板宽度有限，内容保持一行                                         |

## 使用规范

1. 面板没有输入框、清空按钮和校验联动，必须由外层自行提供「已选结果 + 清空」入口。
2. 必须显式给 `options` 提供稳定的 `value`，用索引当值会在数据更新后错乱。
3. 放在表单里时应配合 `FormItem` 的 `prop` 手动触发 `change` 校验，不能依赖内部输入事件。
4. 面板高度固定且各列独立滚动，外层容器不要写 `overflow: hidden`，否则末列被裁切。
5. 多选（`props.multiple`）时值为二维数组，回填前要与后端确认结构，避免少一层。
6. 面板宽度有限，`#default` 插槽内文字必须单行省略，长文案用 `Tooltip` 补充。

## 反例

```vue
<!-- 错误：直接用面板替代表单选择，既没有清空入口也没有展示当前值，用户不知道选中了什么 -->
<el-cascader-panel v-model="region" :options="options" />
<span>{{ region }}</span>
```

## 示例

```vue
<script setup lang="ts">
import { ref } from 'vue'

const region = ref<string[]>([])
const options = [
  { value: 'zj', label: '浙江', children: [{ value: 'hz', label: '杭州' }] },
  { value: 'js', label: '江苏', children: [{ value: 'nj', label: '南京' }] },
]

// 面板不含输入框，需要自己提供清空与回显
function clear() {
  region.value = []
}
</script>

<template>
  <div class="panel-box">
    <div class="panel-head">
      <span>已选：{{ region.length ? region.join(' / ') : '未选择' }}</span>
      <el-button link type="primary" :disabled="!region.length" @click="clear">清空</el-button>
    </div>

    <el-cascader-panel v-model="region" :options="options" :props="{ checkStrictly: false }" />
  </div>
</template>
```
