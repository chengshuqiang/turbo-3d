---
skill: vue3
title: v-cloak
category: 内置指令
names: [v-cloak]
summary: 运行时编译场景下隐藏未编译模板，避免花括号语法闪现
---

# `v-cloak`

> 返回目录：[index.md](../index.md)

## 用途

在 Vue 完成模板编译前保留该属性，配合 CSS 隐藏元素，编译完成后属性被移除、内容显示。
属于内置指令，只对浏览器内实时编译模板的场景有意义。

## 何时使用 / 何时不用

- 用：通过 CDN 引入 Vue、直接在 HTML 里写模板的无构建环境。
- 用：单页内嵌一小段 Vue 模板且首屏需要避免闪烁。
- 不用：使用 SFC 与构建工具的项目，模板在构建期已编译，不会闪现。
- 不用：SSR 项目，服务端已输出正确 HTML，用它会隐藏首屏内容。

## 签名与返回值

```vue
<div v-cloak>{{ message }}</div>
```

无参数、无返回值；编译完成后该属性会从元素上移除。

| 参数 / 选项 | 类型                          | 说明与默认值                         |
| ----------- | ----------------------------- | ------------------------------------ |
| 参数        | 无                            | 不接受表达式                         |
| 配套样式    | `[v-cloak] { display: none }` | 必须写在全局样式，不能写在 scoped 中 |
| 生效前提    | 运行时编译                    | 使用含编译器的完整版 vue 构建        |

## 使用规范

1. 必须在全局 CSS 中定义 `[v-cloak]` 规则，scoped 样式作用不到初始 HTML。
2. 只在无构建环境使用，SFC 项目加了也不会生效，反而可能隐藏内容。
3. SSR 场景禁用，否则用户会看到空白直到客户端激活完成。
4. 隐藏整块内容会推迟首屏可见时间，尽量缩小包裹范围。
5. 与 `v-if` 配合时注意初始状态，避免隐藏后一直不显示。
6. 现代项目优先使用构建工具与 SFC，从根上消除模板闪现问题。

## 反例

```vue
<!-- 错误：样式写在 scoped 中，初始 HTML 拿不到该规则，仍会闪现 -->
<style scoped>
[v-cloak] {
  display: none;
}
</style>

<!-- 错误：SSR 页面使用，首屏内容被隐藏直到激活完成 -->
<div id="app" v-cloak>{{ content }}</div>
```

## 示例

```html
<!-- 无构建环境：CDN 引入完整版 Vue -->
<div id="app" v-cloak>
  <p>{{ message }}</p>
</div>

<!-- 全局样式，必须与模板同在页面中 -->
<style>
  [v-cloak] {
    display: none;
  }
</style>

<script src="https://unpkg.com/vue@3/dist/vue.global.js"></script>
<script>
  const { createApp, ref } = Vue
  createApp({
    setup() {
      const message = ref('加载完成')
      return { message }
    },
  }).mount('#app')
</script>
```
