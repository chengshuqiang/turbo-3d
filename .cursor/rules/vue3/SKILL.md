---
name: vue3
title: Vue 3
package: vue
version: 3.x
description: Vue 3 开发规范与 API 用法：响应式 API（ref/shallowRef/reactive/computed/watch/toRefs...）、组合式 API（provide/inject/useTemplateRef/useModel/useId）、SFC 宏（defineProps/defineEmits/defineModel/defineExpose）、生命周期钩子、内置组件（Transition/KeepAlive/Teleport/Suspense）、内置指令（v-for/v-model/v-memo）与全局 API（createApp/h/mergeProps/app.config）。当项目使用 Vue 3、编写 .vue 组件，或需要确认某个响应式/组合式 API 的正确用法与禁止写法时使用。
tags: [vue3, frontend, composition-api, reactivity, api]
docs: https://cn.vuejs.org/api/
---

# Vue 3 开发规范

## 适用场景

- 编写或重构 `.vue` 组件，需要确认 `<script setup>`、props、emit、v-model 的标准写法。
- 拿不准该用 `ref` 还是 `reactive`、该用 `watch` 还是 `watchEffect`、如何避免响应性丢失。
- 需要处理异步竞态、组件卸载清理、`KeepAlive` 缓存刷新、`Teleport` 定位等常见坑。
- 需要确认某个内置组件（`Transition`/`Suspense`/`Teleport`）、内置指令或全局 API 的正确用法。
- 排查"数据改了视图不更新"、"重复渲染"、"内存泄漏"类问题。

## 使用流程

1. 先确认项目安装的包与主版本（查 `package.json` 与 lock 文件），不同大版本的 API 不通用。
2. 在本 skill 的 [index.md](index.md) 按业务意图锁定条目，再打开对应的 `references/<file>.md`，不要一次性读全部。
3. 按该条目的"关键 API / 使用规范"写代码；属性名、事件名、导出名以安装版本的官方文档为准，不凭记忆补参数。
4. 完成后逐条对照本文件"自检清单"，并跑项目自身的类型检查、Lint 与构建。

## 通用规范

1. **组件写法**：新组件统一 `<script setup lang="ts">` + `<style scoped>`；不再写 `setup()` 返回对象与 `components` 选项。
2. **命名**：组件文件 PascalCase，模板中用 PascalCase 标签；emit 事件用 kebab-case 触发、camelCase 声明；props 用 camelCase，模板里可写 kebab-case。
3. **props 只读**：子组件禁止直接赋值 props，需要派生用 `computed`，需要双向用 `defineModel` 或 `emit('update:xxx')`。
4. **类型**：props/emits 必须用类型声明（`defineProps<Props>()`、`defineEmits<{ change: [v: string] }>()`），禁止 `any` 透传。
5. **状态归属**：局部状态留在组件内；跨层级用 `provide/inject`；跨页面共享才用 Pinia，不要用事件总线。
6. **副作用清理**：定时器、事件监听、`ResizeObserver`、WebSocket、图表实例必须在 `onBeforeUnmount` 或 `onScopeDispose` 中释放。
7. **异步规范**：所有 `await` 之后的响应式赋值都要考虑竞态与卸载（模块级序号判断或 `effectScope` 停止）。
8. **性能**：`v-for` 必须有业务唯一 key；不要在同一个元素上同时用 `v-if` 与 `v-for`（先用 `computed` 过滤数据）；大对象用 `shallowRef`/`markRaw`，长列表用 `v-memo` 或虚拟滚动。
9. **可访问性**：语义标签优先（`button`/`label`/`nav`），图标按钮补 `aria-label`，`useId()` 生成 `id` 关联 `for`/`aria-describedby`。
10. **自检**：提交前确认无 `console.log`、无未使用导入、`vue-tsc` 类型检查通过、SFC 单文件不超过 400 行。

## 组件 / API 目录

共 103 个条目，已拆分为 `references/` 下的单文件：**先读 [index.md](index.md) 选型，再按需打开对应文件**，不要一次性读取全部。

| 分类             | 条目数 |
| ---------------- | ------ |
| 响应式：核心     | 11     |
| 响应式：工具     | 16     |
| 组合式：组件实例 | 12     |
| SFC 宏           | 8      |
| 生命周期         | 12     |
| 内置组件         | 7      |
| 内置指令         | 15     |
| 全局 API         | 22     |

完整清单与文件映射见 [index.md](index.md)。

## 代码模板

```vue
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'

interface Props {
  id: string
  readonly?: boolean
}
const props = withDefaults(defineProps<Props>(), { readonly: false })
const emit = defineEmits<{ change: [value: string]; close: [] }>()
// 3.4+ 用 defineModel 定义 v-model，不再手写 props + update 事件
const model = defineModel<string>({ default: '' })

const loading = ref(false)
const displayId = computed(() => props.id.trim().toUpperCase())
const inputRef = useTemplateRef<HTMLInputElement>('input')
let seq = 0 // 竞态序号：只接受最后一次请求的结果

watch(
  () => props.id,
  async (id, oldId) => {
    if (!id || id === oldId) return
    const current = ++seq
    loading.value = true
    try {
      const detail = await fetchDetail(id)
      if (current !== seq) return // 丢弃过期响应
      model.value = detail.title
    } finally {
      if (current === seq) loading.value = false
    }
  },
  { immediate: true },
)

// DOM 就绪后再聚焦：挂载前 inputRef.value 为 null
onMounted(() => inputRef.value?.focus())

const onResize = () => emit('change', model.value)
window.addEventListener('resize', onResize)
// 卸载前必须清理副作用，否则重复进入会叠加监听
onBeforeUnmount(() => window.removeEventListener('resize', onResize))
</script>

<template>
  <div class="detail" :class="{ 'is-readonly': props.readonly }">
    <span>{{ loading ? '加载中…' : displayId }}</span>
    <!-- 模板自动解包，不要写 model.value -->
    <input ref="input" v-model.trim="model" :disabled="props.readonly" />
  </div>
</template>

<style scoped>
.detail.is-readonly {
  opacity: 0.7;
}
</style>
```

## 常见错误对照

| 现象                                | 根因                                              | 正确做法                                             |
| ----------------------------------- | ------------------------------------------------- | ---------------------------------------------------- |
| 改了数据视图不更新                  | 整体替换 `reactive` 变量，或直接解构了 `reactive` | 用 `Object.assign` 合并；解构前先 `toRefs`           |
| 子组件报"props 只读"警告            | 在子组件里直接赋值 props                          | 派生用 `computed`，双向用 `defineModel`              |
| `watch` 回调不触发                  | 监听的是非响应式值，或依赖在 `await` 后才读取     | 传函数源 `() => obj.x`，`watchEffect` 只依赖同步读取 |
| 快速切换后显示旧数据                | 异步请求无竞态控制                                | 用递增序号或 `AbortController` 丢弃过期响应          |
| 页面来回切换后卡顿、请求翻倍        | 定时器/监听器未清理                               | `onBeforeUnmount` 统一释放，或 `onScopeDispose`      |
| 列表删除后显示错行                  | `v-for` 用数组下标当 key                          | 用业务唯一 id 作 `key`                               |
| `Suspense` 内组件报错白屏           | 未做错误兜底                                      | 父级 `onErrorCaptured` 捕获并降级渲染                |
| `Teleport` 到 body 后定位错位       | 祖先有 `transform` 改变了 fixed 参照              | 把弹层节点移出 transform 容器                        |
| 缓存页返回后数据不刷新              | 只在 `onMounted` 拉数据                           | 在 `onActivated` 中刷新，`onDeactivated` 暂停轮询    |
| SSR 与客户端 DOM 不一致报 hydration | 渲染用了 `Math.random()`/`Date.now()`             | 用 `useId()` 或把随机逻辑放 `onMounted`              |

## 自检清单

- [ ] 组件统一 `<script setup lang="ts">`，props/emits 有类型声明与默认值
- [ ] 没有直接赋值 props，双向绑定用 `defineModel` 或 `update:` 事件
- [ ] `watch` 源明确，异步回调有竞态或卸载保护
- [ ] 所有副作用（定时器、监听、观察器）都在卸载钩子中清理
- [ ] `v-for` 使用业务唯一 key，未在同一元素上同时使用 `v-if` 与 `v-for`
- [ ] 大对象/第三方实例使用 `shallowRef` 或 `markRaw`，未进深层响应式
- [ ] `v-html` 只渲染可信内容，图标按钮有 `aria-label`
- [ ] `vue-tsc` 类型检查通过，无未使用导入与 `console.log` 残留
