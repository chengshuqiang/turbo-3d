---
skill: vueuse
title: createReusableTemplate
category: Component 组件
names: [createReusableTemplate]
summary: 在同一组件内定义一次模板片段并在多处复用，避免为复用而拆分子组件
---

# `createReusableTemplate`

> VueUse（vueuse）· 分类：Component 组件
> 返回目录：[index.md](../index.md)

## 用途

返回 `[DefineTemplate, ReuseTemplate]` 一对组件：用 `<DefineTemplate>` 定义一段模板（可以带插槽参数），再在同一个 SFC 里用 `<ReuseTemplate>` 多次渲染。用于"同一段结构在模板里出现两三次、且逻辑与当前组件强耦合"的场景，避免只为复用而拆出无意义子组件、或复制粘贴出多份。

## 何时使用 / 何时不用

- 用：同一段结构在组件内出现多次（列表项不同位置、桌面/移动两套布局）。
- 用：片段要访问当前组件的作用域变量，不想层层传 props。
- 用：重构期间临时复用，暂不打算抽出公共组件。
- 不用：片段会被多个组件复用，应该抽成真正的子组件。
- 不用：片段本身有独立状态与生命周期，子组件更合适。
- 不用：只需要一个动态区域，`<slot>` 或 `v-for` 就够了。

## 签名与返回值

```ts
const [DefineTemplate, ReuseTemplate] = createReusableTemplate<ParamType, BindType>(options?)
```

| 参数 / 选项            | 类型      | 说明与默认值                            |
| ---------------------- | --------- | --------------------------------------- |
| `options.name`         | `string`  | 内部组件名，仅调试用                    |
| `options.inheritAttrs` | `boolean` | 是否透传属性，默认 `false`              |
| 泛型 `ParamType`       | —         | `DefineTemplate` 插槽向外提供的参数类型 |
| 泛型 `BindType`        | —         | `ReuseTemplate` 接收的数据类型          |

返回两个组件：`<DefineTemplate v-slot="{ ... }">` 定义内容，`<ReuseTemplate :data="...">` 渲染；同一对组件可渲染多次。

## 使用规范

1. `DefineTemplate` 必须写在模板中且只写一次，多次定义只有最后一份生效（以安装版本行为为准）。
2. `DefineTemplate` 定义的内容不会直接渲染，忘记放 `ReuseTemplate` 会看不到任何东西。
3. 定义内的作用域是当前组件，可以直接用 `setup` 里的变量，但这意味着片段与组件强耦合，不适合跨文件复用。
4. 传给 `ReuseTemplate` 的数据是"渲染参数"，不是 props 响应式代理，需要响应式就传 ref 或在使用处解包。
5. `inheritAttrs` 默认 `false`，`class` / 事件不会自动落到根元素，需要显式绑定。
6. 每渲染一次 `ReuseTemplate` 都会创建独立的组件实例，内部若有 DOM 引用要按实例区分。
7. SSR 安全：它只是组件封装，服务端渲染正常支持，但片段内不要读 `window`。
8. 片段里避免写死 `key`，多个 `ReuseTemplate` 并列时用外层 `v-for` 的 `key` 区分。

## 反例

```vue
<template>
  <!-- 错误：只定义不渲染，页面空白 -->
  <DefineTemplate>
    <div>内容</div>
  </DefineTemplate>

  <!-- 错误：同一片段定义两次，只有一份生效，容易误判 -->
  <DefineTemplate><div>A</div></DefineTemplate>
  <DefineTemplate><div>B</div></DefineTemplate>
</template>
```

## 示例

```vue
<script setup lang="ts">
import { createReusableTemplate } from '@vueuse/core'
import { ref } from 'vue'

interface User {
  id: number
  name: string
  role: string
}

const users = ref<User[]>([
  { id: 1, name: '张三', role: '管理员' },
  { id: 2, name: '李四', role: '编辑' },
])

// 定义一个"用户卡片"片段，带插槽参数
const [DefineUserCard, ReuseUserCard] = createReusableTemplate<{ user: User; compact?: boolean }>()
</script>

<template>
  <!-- 定义一次 -->
  <DefineUserCard v-slot="{ user, compact }">
    <div class="card" :class="{ 'card--compact': compact }">
      <strong>{{ user.name }}</strong>
      <span v-if="!compact">{{ user.role }}</span>
    </div>
  </DefineUserCard>

  <!-- 桌面列表：完整信息 -->
  <section class="desktop">
    <ReuseUserCard v-for="u in users" :key="u.id" :user="u" />
  </section>

  <!-- 移动端：紧凑模式，复用同一份模板 -->
  <section class="mobile">
    <ReuseUserCard v-for="u in users" :key="`m-${u.id}`" :user="u" :compact="true" />
  </section>
</template>
```
