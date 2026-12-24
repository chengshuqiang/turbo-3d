---
skill: vue3
title: shallowReadonly
category: 响应式：核心
names: [shallowReadonly]
summary: 仅第一层只读的代理，嵌套内容仍可修改，开销低于 readonly
---

# `shallowReadonly`

> 返回目录：[index.md](../index.md)

## 用途

创建只有根级属性只读的代理，读取保持响应性，但嵌套对象不受只读保护。
属于响应式核心 API，用于大对象只需防止顶层被误替换、又不想承担深层代理开销的场景。

## 何时使用 / 何时不用

- 用：对外暴露大配置对象，只要求调用方不能替换根级字段。
- 用：高频读取的大对象，深层只读代理会带来额外开销。
- 用：嵌套部分是第三方实例或只读结构，无需再包一层代理。
- 不用：需要防止修改任意层级，用 `readonly`。
- 不用：需要彻底冻结数据，用 `Object.freeze` 更彻底且无代理开销。

## 签名与返回值

```ts
shallowReadonly<T extends object>(target: T): ShallowReadonly<T>
```

返回根级只读的代理，嵌套值保持原引用，可被正常修改且不告警。

| 参数 / 选项 | 类型                 | 说明与默认值                 |
| ----------- | -------------------- | ---------------------------- |
| `target`    | `object`             | 建议传响应式对象才能保持响应 |
| 返回值      | `ShallowReadonly<T>` | 类型层面只把根级转为只读     |
| 写入行为    | 根级告警             | 嵌套写入无提示               |

## 使用规范

1. 只保护第一层，改 `state.nested.a` 不会被拦截，团队约定必须写清楚。
2. 想保持响应性，源对象必须是 `reactive` 或 `ref` 包裹过的。
3. 它与源对象共享数据，源被修改时只读视图同步更新，不是快照。
4. 不要过度信任类型系统，`ShallowReadonly<T>` 的嵌套字段依然是可写类型。
5. 与 `readonly` 的选择标准是「嵌套是否需要保护」，而不是性能直觉。
6. 作为 `provide` 输出时注释里说明嵌套可变，避免使用方误判。

## 反例

```ts
// 错误：以为嵌套也被保护
const cfg = shallowReadonly(reactive({ theme: { color: 'red' } }))
cfg.theme.color = 'blue' // 不告警，直接改了

// 错误：包裹普通对象后期望响应，只有只读没有响应性
const view = shallowReadonly({ count: 0 })
```

## 示例

```ts
import { reactive, shallowReadonly } from 'vue'

interface ThemeConfig {
  name: string
  tokens: Record<string, string>
}

const theme = reactive<ThemeConfig>({
  name: 'light',
  tokens: { primary: '#3b82f6' },
})

// 根级只读：禁止整体替换 name，tokens 内部仍可调整
const themeView = shallowReadonly(theme)

function switchTheme(name: string) {
  theme.name = name
}

function updateToken(key: string, value: string) {
  theme.tokens[key] = value // 嵌套可变，这是 shallowReadonly 的已知边界
}

export { themeView, switchTheme, updateToken }
```
