# Vue 3 目录

> 选型索引：先在本文件确认「用哪个」，再打开 `references/<file>.md` 看该条目的完整规范。
> 何时使用、通用规范、代码模板与自检清单见 [SKILL.md](SKILL.md)；本文件只负责"用哪个"，具体写法见对应 reference。

## 全局 API

| 组件 / API                                 | 用途摘要                                                                      | 文件                                                                          |
| ------------------------------------------ | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `app.component`                            | 只注册高频基础组件（图标、骨架）                                              | [app-component.md](references/app-component.md)                               |
| `app.config.errorHandler`                  | 全局错误上报入口，记录 err、instance、info 三要素                             | [app-config-error-handler.md](references/app-config-error-handler.md)         |
| `app.config.globalProperties`              | 仅给模板用的工具方法，必须补类型声明                                          | [app-config-global-properties.md](references/app-config-global-properties.md) |
| `app.directive`                            | 注册全局指令（权限、埋点）                                                    | [app-directive.md](references/app-directive.md)                               |
| `app.provide`                              | 应用级依赖注入，供所有组件 inject                                             | [app-provide.md](references/app-provide.md)                                   |
| `app.runWithContext`                       | 在 app 上下文之外调用 inject 时包裹执行                                       | [app-run-with-context.md](references/app-run-with-context.md)                 |
| `app.use`                                  | 安装插件，同一插件只装一次                                                    | [app-use.md](references/app-use.md)                                           |
| `cloneVNode`                               | 需要给已有 vnode 追加属性时先克隆                                             | [clone-vnode.md](references/clone-vnode.md)                                   |
| `createApp`                                | 入口创建应用，链式 .use() 后 mount('#app')                                    | [create-app.md](references/create-app.md)                                     |
| `createSSRApp`                             | SSR/同构项目入口用它替代 createApp                                            | [create-ssrapp.md](references/create-ssrapp.md)                               |
| `createVNode`                              | 需要精确控制 props 与插槽对象时用它，是 h 的底层实现，不做归一化              | [create-vnode.md](references/create-vnode.md)                                 |
| `defineComponent`                          | 在 .ts 中定义组件时包一层获得类型推导，script setup 场景不需要                | [define-component.md](references/define-component.md)                         |
| `defineCustomElement`                      | 把组件导出为 Web Component 供外部使用                                         | [define-custom-element.md](references/define-custom-element.md)               |
| `h`                                        | 渲染函数、编程式组件、插槽透传时用 h(Comp, props, slots)                      | [h.md](references/h.md)                                                       |
| `isVNode`                                  | 判断插槽内容是否是 vnode                                                      | [is-vnode.md](references/is-vnode.md)                                         |
| `mergeProps`                               | 合并默认属性与透传属性（class/style 会自动合并）                              | [merge-props.md](references/merge-props.md)                                   |
| `render`                                   | 命令式把 vnode 渲染到容器，render(null, el) 卸载；无应用上下文                | [render.md](references/render.md)                                             |
| `resolveComponent`                         | 渲染函数里按注册名解析组件                                                    | [resolve-component.md](references/resolve-component.md)                       |
| `resolveDirective`                         | 渲染函数里解析指令，未注册返回 undefined                                      | [resolve-directive.md](references/resolve-directive.md)                       |
| `version`                                  | 做版本兼容分支（如判断是否支持 3.5 API）                                      | [version.md](references/version.md)                                           |
| `Fragment` / `Text` / `Comment` / `Static` | 特殊 vnode 类型符号：多根节点用 Fragment 且子节点带 key，其余三种业务基本不用 | [vnode-types.md](references/vnode-types.md)                                   |
| `withDirectives`                           | 渲染函数里给 vnode 挂指令，withDirectives(vnode, [[dir, value]])              | [with-directives.md](references/with-directives.md)                           |

## 内置组件

| 组件 / API                      | 用途摘要                                                  | 文件                                                  |
| ------------------------------- | --------------------------------------------------------- | ----------------------------------------------------- |
| `Component` / `<component :is>` | 动态组件切换用，is 传组件对象或已注册名称                 | [component.md](references/component.md)               |
| `KeepAlive`                     | 页面缓存用 include/exclude 精确匹配组件名，并配 :max 上限 | [keep-alive.md](references/keep-alive.md)             |
| `Slot` / `<slot>`               | 用命名插槽 + v-bind 传作用域数据，并提供兜底内容          | [slot.md](references/slot.md)                         |
| `Suspense`                      | 只与 async setup 的组件搭配，提供 #default 与 #fallback   | [suspense.md](references/suspense.md)                 |
| `Teleport`                      | 弹层、Toast 挂到 body，用 to="body                        | [teleport.md](references/teleport.md)                 |
| `TransitionGroup`               | 列表增删排序动效用它，每个子项必须有唯一 key              | [transition-group.md](references/transition-group.md) |
| `Transition`                    | 单元素进出场动画，必须给 name 并配合 v-if/v-show 切换     | [transition.md](references/transition.md)             |

## 响应式：核心

| 组件 / API        | 用途摘要                                                              | 文件                                                    |
| ----------------- | --------------------------------------------------------------------- | ------------------------------------------------------- |
| `computed`        | 一切派生数据都用它，保持纯函数、可缓存                                | [computed.md](references/computed.md)                   |
| `reactive`        | 表单聚合对象、局部状态用它，取用无需 .value                           | [reactive.md](references/reactive.md)                   |
| `readonly`        | 对外暴露只读状态（store state、共享配置）时包一层                     | [readonly.md](references/readonly.md)                   |
| `ref`             | 基本类型、需要整体替换、需要跨函数传递时用                            | [ref.md](references/ref.md)                             |
| `shallowReactive` | 只需第一层响应的大配置对象用它，减少深层代理开销                      | [shallow-reactive.md](references/shallow-reactive.md)   |
| `shallowReadonly` | 大对象只有顶层需要只读时用，性能优于 readonly                         | [shallow-readonly.md](references/shallow-readonly.md)   |
| `shallowRef`      | 第三方实例（图表、编辑器、DOM、类实例）用它，只对整体赋值触发更新     | [shallow-ref.md](references/shallow-ref.md)             |
| `watchEffect`     | 依赖多且全部在同步代码中读取时用，省去手写源                          | [watch-effect.md](references/watch-effect.md)           |
| `watchPostEffect` | 需要读取更新后 DOM 布局时用（等价 flush: 'post'）                     | [watch-post-effect.md](references/watch-post-effect.md) |
| `watchSyncEffect` | 需要在渲染前同步响应、阻断非法值时用                                  | [watch-sync-effect.md](references/watch-sync-effect.md) |
| `watch`           | 源明确、需要旧值或惰性执行时用，{ immediate, deep, flush } 按需显式给 | [watch.md](references/watch.md)                         |

## 响应式：工具

| 组件 / API                          | 用途摘要                                                               | 文件                                                    |
| ----------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------- |
| `customRef`                         | 需要自定义 get/set（防抖、校验、日志）时用，返回 { get, set }          | [custom-ref.md](references/custom-ref.md)               |
| `effect` / `stop` / `pauseTracking` | 底层副作用与依赖收集开关，仅库代码使用，必须用 effectScope 归组并 stop | [effect.md](references/effect.md)                       |
| `effectScope`                       | 在组件外批量创建并统一停止副作用时用，scope.run() 后 scope.stop()      | [effect-scope.md](references/effect-scope.md)           |
| `getCurrentScope`                   | 库代码判断是否处于活动 scope，决定是否告警                             | [get-current-scope.md](references/get-current-scope.md) |
| `isProxy`                           | 判断值是否已被 reactive/readonly 包装，避免二次代理                    | [is-proxy.md](references/is-proxy.md)                   |
| `isReactive`                        | 仅在库代码或调试中区分响应式代理                                       | [is-reactive.md](references/is-reactive.md)             |
| `isReadonly`                        | 库代码判断是否已是只读代理，避免重复包装                               | [is-readonly.md](references/is-readonly.md)             |
| `isRef`                             | 编写通用工具函数时判断入参是否 ref，再决定取值方式                     | [is-ref.md](references/is-ref.md)                       |
| `markRaw`                           | 第三方实例、纯数据大对象标记跳过代理                                   | [mark-raw.md](references/mark-raw.md)                   |
| `onScopeDispose`                    | composable 内部登记清理逻辑，比 onUnmounted 更利于复用                 | [on-scope-dispose.md](references/on-scope-dispose.md)   |
| `toRaw`                             | 取回代理背后的原始对象，用于交给第三方库或比较引用，改它不会触发更新   | [to-raw.md](references/to-raw.md)                       |
| `toRef`                             | 从 props 或 reactive 中取单个属性并保持响应，如 toRef(props, 'id')     | [to-ref.md](references/to-ref.md)                       |
| `toRefs`                            | 解构 reactive 或 props 前必须用它，保证解构后仍响应                    | [to-refs.md](references/to-refs.md)                     |
| `toValue`                           | 3.3+ 编写通用 composable 时统一处理「值/ref/getter」入参               | [to-value.md](references/to-value.md)                   |
| `triggerRef`                        | shallowRef 内部变化后手动触发更新                                      | [trigger-ref.md](references/trigger-ref.md)             |
| `unref`                             | 兼容「普通值或 ref」的入参统一取值                                     | [unref.md](references/unref.md)                         |

## SFC 宏

| 组件 / API             | 用途摘要                                                         | 文件                                                              |
| ---------------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------- |
| `defineAsyncComponent` | 路由级或重组件懒加载，必须配 loadingComponent 与 errorComponent  | [define-async-component.md](references/define-async-component.md) |
| `defineEmits`          | 用类型签名声明，{ change: [value: string] } 获得参数类型校验     | [define-emits.md](references/define-emits.md)                     |
| `defineExpose`         | 父组件确实需要调用子组件方法时才暴露，只暴露必要方法             | [define-expose.md](references/define-expose.md)                   |
| `defineModel`          | 3.4+ 定义 v-model，defineModel<string>({ default: '' }) 直接读写 | [define-model.md](references/define-model.md)                     |
| `defineOptions`        | 3.3+ 声明 name、inheritAttrs 等选项                              | [define-options.md](references/define-options.md)                 |
| `defineProps`          | 类型声明 props，默认值交给 withDefaults                          | [define-props.md](references/define-props.md)                     |
| `defineSlots`          | 需要给插槽 props 提供类型提示时用                                | [define-slots.md](references/define-slots.md)                     |
| `withDefaults`         | 只配合类型式 defineProps 使用                                    | [with-defaults.md](references/with-defaults.md)                   |

## 组合式：组件实例

| 组件 / API           | 用途摘要                                                                               | 文件                                                          |
| -------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `getCurrentInstance` | 仅在编写插件/库时访问实例                                                              | [get-current-instance.md](references/get-current-instance.md) |
| `inject`             | 取依赖时必须给默认值或显式断言类型，缺失时明确报错                                     | [inject.md](references/inject.md)                             |
| `nextTick`           | DOM 更新后读取尺寸、聚焦、滚动时 await nextTick()                                      | [next-tick.md](references/next-tick.md)                       |
| `provide`            | 跨层级传依赖，key 用 Symbol 或 InjectionKey<T>                                         | [provide.md](references/provide.md)                           |
| `useAttrs`           | 透传属性到子组件或根元素时用，需先 inheritAttrs: false                                 | [use-attrs.md](references/use-attrs.md)                       |
| `useCssModule`       | CSS Modules 下取类名，如 useCssModule().title                                          | [use-css-module.md](references/use-css-module.md)             |
| `useCssVars`         | 需要把响应式值写进 CSS 变量时用，返回后配 var(--x) 使用                                | [use-css-vars.md](references/use-css-vars.md)                 |
| `useId`              | 生成 SSR 稳定的唯一 id，用于 label for 与 aria-* 关联                                  | [use-id.md](references/use-id.md)                             |
| `useModel`           | 在 composable 中消费 v-model，需传 props 对象与 prop 名                                | [use-model.md](references/use-model.md)                       |
| `useSlots`           | 需要编程式判断插槽是否存在时用，如 useSlots().default                                  | [use-slots.md](references/use-slots.md)                       |
| `useSSRContext`      | 服务端 setup 中取当前请求的 SSR 上下文，向 HTML 模板注入首屏数据，客户端返回 undefined | [use-ssr-context.md](references/use-ssr-context.md)           |
| `useTemplateRef`     | 3.5+ 获取模板引用，useTemplateRef<HTMLInputElement>('input')，返回 ref                 | [use-template-ref.md](references/use-template-ref.md)         |

## 生命周期

| 组件 / API          | 用途摘要                                         | 文件                                                        |
| ------------------- | ------------------------------------------------ | ----------------------------------------------------------- |
| `onActivated`       | KeepAlive 缓存页每次进入时刷新列表               | [on-activated.md](references/on-activated.md)               |
| `onBeforeMount`     | 挂载前最后一次修改初始状态，此时还没有 DOM       | [on-before-mount.md](references/on-before-mount.md)         |
| `onBeforeUnmount`   | 清理定时器、事件监听、ResizeObserver、图表实例   | [on-before-unmount.md](references/on-before-unmount.md)     |
| `onBeforeUpdate`    | 更新前读取旧 DOM 状态做对比                      | [on-before-update.md](references/on-before-update.md)       |
| `onDeactivated`     | 离开缓存页时暂停轮询、动画、定时器               | [on-deactivated.md](references/on-deactivated.md)           |
| `onErrorCaptured`   | 捕获子组件错误并上报，返回 false 阻止继续冒泡    | [on-error-captured.md](references/on-error-captured.md)     |
| `onMounted`         | 需要 DOM、初始化第三方库、发首次请求时用         | [on-mounted.md](references/on-mounted.md)                   |
| `onRenderTracked`   | 开发期调试依赖收集                               | [on-render-tracked.md](references/on-render-tracked.md)     |
| `onRenderTriggered` | 开发期定位重复渲染来源                           | [on-render-triggered.md](references/on-render-triggered.md) |
| `onServerPrefetch`  | SSR 首屏数据预取，需返回 Promise                 | [on-server-prefetch.md](references/on-server-prefetch.md)   |
| `onUnmounted`       | 组件销毁后的外部引用收尾（如从全局缓存移除自身） | [on-unmounted.md](references/on-unmounted.md)               |
| `onUpdated`         | 依赖最新 DOM 的测量与同步                        | [on-updated.md](references/on-updated.md)                   |

## 内置指令

| 组件 / API  | 用途摘要                                                             | 文件                                    |
| ----------- | -------------------------------------------------------------------- | --------------------------------------- |
| `v-bind`    | 用 v-bind="obj" 批量透传 props，或 :[dynamicKey] 动态键              | [v-bind.md](references/v-bind.md)       |
| `v-cloak`   | 无构建环境（CDN 引入）时防止模板语法闪现，配 [v-cloak]{display:none} | [v-cloak.md](references/v-cloak.md)     |
| `v-else-if` | 多分支条件渲染，必须紧跟 v-if 的兄弟节点                             | [v-else-if.md](references/v-else-if.md) |
| `v-else`    | 兜底分支，紧邻 v-if/v-else-if                                        | [v-else.md](references/v-else.md)       |
| `v-for`     | 必须同时写 :key，key 取业务唯一值，遍历时避免在模板内做计算          | [v-for.md](references/v-for.md)         |
| `v-html`    | 只渲染可信、已消毒的 HTML（如后端富文本经过清洗）                    | [v-html.md](references/v-html.md)       |
| `v-if`      | 条件不常变、需要销毁重建（重置子组件状态）时用                       | [v-if.md](references/v-if.md)           |
| `v-memo`    | 长列表局部冻结渲染，v-memo="[row.id, row.status]                     | [v-memo.md](references/v-memo.md)       |
| `v-model`   | 表单双向绑定，.lazy/.number/.trim 按语义显式添加                     | [v-model.md](references/v-model.md)     |
| `v-on`      | 事件绑定用 @，修饰符按需叠加（.stop/.prevent/.once）                 | [v-on.md](references/v-on.md)           |
| `v-once`    | 一次性渲染的静态内容用，跳过后续更新                                 | [v-once.md](references/v-once.md)       |
| `v-pre`     | 需要展示 {{ }} 原文（文档、示例代码）时用                            | [v-pre.md](references/v-pre.md)         |
| `v-show`    | 频繁切换的显隐用它，保留 DOM 与组件状态                              | [v-show.md](references/v-show.md)       |
| `v-slot`    | #name="slotProps" 解构插槽 props，必要时给默认值兜底                 | [v-slot.md](references/v-slot.md)       |
| `v-text`    | 等价 textContent，纯文本输出时用                                     | [v-text.md](references/v-text.md)       |
