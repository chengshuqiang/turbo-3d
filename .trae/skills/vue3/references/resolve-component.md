---
skill: vue3
title: resolveComponent
category: 全局 API
names: [resolveComponent]
summary: 在渲染函数中按注册名解析组件，用于配置驱动的动态渲染
---

# `resolveComponent`

> 返回目录：[index.md](../index.md)

## 用途

在渲染函数里按名字查找已注册的组件，返回可用于 `h` 的组件定义。
属于全局 API 中的渲染辅助函数，只在渲染函数中有效，模板编译后也用同样机制解析组件名。

## 何时使用 / 何时不用

- 用：动态配置驱动渲染，组件名来自后端配置或路由 meta。
- 用：迁移 Vue 2 渲染函数代码，暂时保留按名解析的写法。
- 用：渲染函数中复用全局注册的组件而不引入依赖。
- 不用：组件已在当前文件导入，直接传给 `h` 即可，类型更安全。
- 不用：在 `setup` 或事件回调里解析组件，那里没有活动渲染上下文。

## 签名与返回值

```ts
resolveComponent(name: string, maybeSelfReference?: boolean): Component | string
```

解析成功返回组件定义；未注册时返回原名字符串并告警，用它调用 `h` 会渲染成普通标签。

| 参数 / 选项          | 类型                  | 说明与默认值                                               |
| -------------------- | --------------------- | ---------------------------------------------------------- |
| `name`               | `string`              | 注册名，PascalCase 与 kebab-case 均可命中                  |
| `maybeSelfReference` | `boolean`             | 为 `true` 时允许解析到组件自身，用于递归组件，默认 `false` |
| 返回值               | `Component \| string` | 未命中返回字符串，需要判空处理                             |

## 使用规范

1. 必须在渲染函数内部调用，写在 `setup` 顶层会得到字符串。
2. 返回类型包含 `string`，使用前判断 `typeof result !== 'string'` 再传给 `h`。
3. 依赖注册表，必须先完成 `app.component` 或局部注册，否则只在控制台留下警告。
4. 递归组件需显式传第二个参数 `true`，否则自身名字解析不到。
5. 优先静态导入组件，按名解析会失去类型检查与跳转能力。
6. 动态名称来自外部输入时要白名单校验，避免渲染出非预期标签。

## 反例

```ts
// 错误：在 setup 顶层调用，此时没有渲染上下文，返回字符串
setup() {
  const Comp = resolveComponent('BaseIcon');
  return () => h(Comp, { name: 'user' });
}
// 错误：不判断返回值类型，未注册时渲染成未知标签
```

## 示例

```ts
import { defineComponent, h, resolveComponent, type PropType } from 'vue'

export default defineComponent({
  name: 'ChartSlot',
  props: {
    chart: { type: String as PropType<'line' | 'bar'>, required: true },
    data: { type: Array as PropType<number[]>, default: () => [] },
  },
  setup(props) {
    return () => {
      // 渲染函数内解析，命中全局注册的 LineChart / BarChart
      const target = resolveComponent(props.chart === 'line' ? 'LineChart' : 'BarChart')
      if (typeof target === 'string') {
        return h('div', { class: 'chart-fallback' }, '图表组件未注册')
      }
      return h(target, { data: props.data })
    }
  },
})
```
