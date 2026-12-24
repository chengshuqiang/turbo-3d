# VueUse 目录

> 选型索引：先在本文件确认「用哪个」，再打开 `references/<file>.md` 看该条目的完整规范。
> 何时使用、通用规范、代码模板与自检清单见 [SKILL.md](SKILL.md)；本文件只负责"用哪个"，具体写法见对应 reference。

## Reactivity 响应式

| 组件 / API                                                                         | 用途摘要                                                                                                            | 文件                                                |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `computedAsync` / `computedEager` / `reactiveComputed`                             | 异步派生数据用 computedAsync（配 onError），需要立即求值用 computedEager，需要返回 reactive 对象用 reactiveComputed | [computed-async.md](references/computed-async.md)   |
| `computedInject`                                                                   | 注入值需要派生计算结果时用                                                                                          | [computed-inject.md](references/computed-inject.md) |
| `ignorableWatch` / `toReactive` / `useVModel` / `useVModels`                       | 需要忽略自身写入引起的 watch 用 ignorableWatch                                                                      | [ignorable-watch.md](references/ignorable-watch.md) |
| `reactify` / `reactifyObject`                                                      | 把普通函数/对象方法转成接受 ref 的响应式版本                                                                        | [reactify.md](references/reactify.md)               |
| `reactiveOmit` / `reactivePick`                                                    | 从响应式对象裁剪字段（提交前剔除多余字段）时用                                                                      | [reactive-omit.md](references/reactive-omit.md)     |
| `refAutoReset` / `refDebounced` / `refThrottled` / `refDefault` / `refWithControl` | 临时状态自动复位用 refAutoReset（配 afterMs），输入防抖用 refDebounced，值可能为空时给默认值用 refDefault           | [ref-auto-reset.md](references/ref-auto-reset.md)   |
| `syncRef` / `syncRefs` / `extendRef`                                               | 两个 ref 双向同步用 syncRef，一对多同步用 syncRefs，给 ref 挂额外计算属性用 extendRef                               | [sync-ref.md](references/sync-ref.md)               |

## Utilities 工具

| 组件 / API                                                        | 用途摘要                                                                                                   | 文件                                                            |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `createEventHook` / `get` / `set` / `isDefined` / `noop` / `rand` | 自定义事件钩子用 createEventHook，按路径取值赋值用 get/set，判空用 isDefined                               | [create-event-hook.md](references/create-event-hook.md)         |
| `useBase64` / `useCached` / `useAsyncQueue` / `promiseTimeout`    | 编解码用 useBase64，缓存函数结果用 useCached，串行队列用 useAsyncQueue，给 Promise 加超时用 promiseTimeout | [use-base64.md](references/use-base64.md)                       |
| `useCycleList`                                                    | 少量选项循环切换（主题、Tab）时用，返回 state/next/prev                                                    | [use-cycle-list.md](references/use-cycle-list.md)               |
| `useDebounceFn` / `useThrottleFn`                                 | 事件回调防抖/节流用它包裹，返回函数带 cancel/flush 方法                                                    | [use-debounce-fn.md](references/use-debounce-fn.md)             |
| `useEventBus`                                                     | 弱耦合的跨组件通知用它，on 后必须 off（或用 useEventBus 返回的 on 自动解绑版本）                           | [use-event-bus.md](references/use-event-bus.md)                 |
| `useMemoize`                                                      | 相同入参需要复用计算结果（列表项转换、解析）时用，支持 cacheKey                                            | [use-memoize.md](references/use-memoize.md)                     |
| `useOffsetPagination`                                             | 只需页码与偏移量计算时用它，解构 currentPage/pageCount/next/prev                                           | [use-offset-pagination.md](references/use-offset-pagination.md) |
| `useStepper`                                                      | 分步流程用 index/current/isFirst/isLast/goTo 驱动，跳转前仍要自己校验                                      | [use-stepper.md](references/use-stepper.md)                     |
| `useTimeoutPoll` / `useToNumber` / `useToString`                  | 定时轮询用 useTimeoutPoll，字符串数字互转用 useToNumber/useToString                                        | [use-timeout-poll.md](references/use-timeout-poll.md)           |

## State 状态

| 组件 / API                                                                                    | 用途摘要                                                                 | 文件                                                        |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ----------------------------------------------------------- |
| `createGlobalState` / `createInjectionState` / `createSharedComposable`                       | 跨组件共享单例用 createGlobalState                                       | [create-global-state.md](references/create-global-state.md) |
| `provideLocal` / `injectLocal`                                                                | 需要在不破坏 SSR 的前提下做就近 provide/inject 时用                      | [provide-local.md](references/provide-local.md)             |
| `useAsyncState`                                                                               | 单次异步任务（详情加载、初始化）用它，解构 state/isLoading/error/execute | [use-async-state.md](references/use-async-state.md)         |
| `useCloned`                                                                                   | 编辑草稿用副本：clone 保留 Date 需自定义，取消 reset、确定 sync          | [use-cloned.md](references/use-cloned.md)                   |
| `useCounter`                                                                                  | 带 min/max 的计数器，用 inc/dec/set/reset 改值，别直接改 ref 绕过边界    | [use-counter.md](references/use-counter.md)                 |
| `useLastChanged`                                                                              | 需要展示"最后更新时间"或据此节流重算时用，返回变更时间戳 ref             | [use-last-changed.md](references/use-last-changed.md)       |
| `useRefHistory` / `useDebouncedRefHistory` / `useThrottledRefHistory` / `useManualRefHistory` | 需要撤销重做时用，返回 history/undo/redo/canUndo                         | [use-ref-history.md](references/use-ref-history.md)         |
| `useStorageAsync` / `useIDBKeyval`                                                            | 需要异步持久化或存储大对象时用 useStorageAsync                           | [use-storage-async.md](references/use-storage-async.md)     |
| `useStorage` / `useLocalStorage` / `useSessionStorage`                                        | 通用持久化用 useStorage，明确生命周期时用后两者                          | [use-storage.md](references/use-storage.md)                 |

## Component 组件

| 组件 / API                                                                                          | 用途摘要                                                                                                     | 文件                                                                  |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| `createReusableTemplate`                                                                            | 需要在同一组件内复用一段模板时用它，返回 [DefineTemplate, ReuseTemplate]                                     | [create-reusable-template.md](references/create-reusable-template.md) |
| `createTemplatePromise`                                                                             | 用模板渲染 Promise 型弹窗（如自定义确认框）时用                                                              | [create-template-promise.md](references/create-template-promise.md)   |
| `tryOnMounted` / `tryOnBeforeMount` / `tryOnBeforeUnmount` / `tryOnUnmounted` / `tryOnScopeDispose` | 在可能脱离组件上下文（composable、库代码）的位置安全注册钩子                                                 | [try-on-mounted.md](references/try-on-mounted.md)                     |
| `useConfirmDialog`                                                                                  | 自定义确认框的流程 hooks：reveal/confirm/cancel + onConfirm，回调只注册一次                                  | [use-confirm-dialog.md](references/use-confirm-dialog.md)             |
| `useMounted` / `useAttrs` / `useId`                                                                 | 判断是否已挂载（避免 SSR 水合不一致）用 useMounted，透传属性用 useAttrs，稳定 id 用 useId                    | [use-mounted.md](references/use-mounted.md)                           |
| `useTemplateRefsList` / `templateRef` / `useCurrentElement`                                         | 动态列表的模板引用集合用 useTemplateRefsList，字符串引用用 templateRef，取当前组件根元素用 useCurrentElement | [use-template-refs-list.md](references/use-template-refs-list.md)     |
| `useVirtualList`                                                                                    | 长列表虚拟滚动用它，传入原始列表并解构 list/containerProps/wrapperProps                                      | [use-virtual-list.md](references/use-virtual-list.md)                 |

## Elements 元素

| 组件 / API                                         | 用途摘要                                                                           | 文件                                                              |
| -------------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `onClickOutside` / `onKeyStroke` / `onLongPress`   | 点击外部关闭弹层、键盘快捷键、长按菜单用它，自动解绑                               | [on-click-outside.md](references/on-click-outside.md)             |
| `useDraggable` / `useDropZone`                     | 面板拖拽、文件拖放区用它，useDraggable 需给 initialValue 与边界约束                | [use-draggable.md](references/use-draggable.md)                   |
| `useElementSize` / `useElementBounding`            | 容器高度自适应用 useElementSize（返回 width/height）                               | [use-element-size.md](references/use-element-size.md)             |
| `useElementVisibility` / `useIntersectionObserver` | 曝光埋点、懒加载用 useIntersectionObserver，回调里取 ([entry]) 判断 isIntersecting | [use-element-visibility.md](references/use-element-visibility.md) |
| `useMouseInElement`                                | 需要相对元素的鼠标坐标（悬浮动效）时用，返回 elementX/elementY/isOutside           | [use-mouse-in-element.md](references/use-mouse-in-element.md)     |
| `useParentElement` / `useActiveElement`            | 需要父级容器做事件代理、或判断当前焦点元素时用                                     | [use-parent-element.md](references/use-parent-element.md)         |
| `useResizeObserver` / `useMutationObserver`        | 监听尺寸变化（图表重绘）、DOM 结构变化（第三方插件）时用                           | [use-resize-observer.md](references/use-resize-observer.md)       |
| `useWindowSize` / `useWindowFocus`                 | 需要窗口宽高做响应式布局、或判断窗口是否聚焦时用                                   | [use-window-size.md](references/use-window-size.md)               |

## Sensors 传感器 / 输入

| 组件 / API                                                               | 用途摘要                                                              | 文件                                                              |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `onKeyDown` / `onKeyUp` / `onKeyPressed` / `onStartTyping`               | 全局键盘事件用前三者                                                  | [on-key-down.md](references/on-key-down.md)                       |
| `useBattery` / `useNetwork` / `useOnline`                                | 低电量提示、网络类型降级、离线横幅用它                                | [use-battery.md](references/use-battery.md)                       |
| `useDeviceMotion` / `useDeviceOrientation` / `useDevicePixelRatio`       | 摇一摇、陀螺仪、高清屏适配用它                                        | [use-device-motion.md](references/use-device-motion.md)           |
| `useDevicesList` / `useDisplayMedia` / `useUserMedia`                    | 摄像头/麦克风/屏幕共享用它，必须处理权限拒绝与设备不存在              | [use-devices-list.md](references/use-devices-list.md)             |
| `useElementHover` / `useElementByPoint` / `useFocus` / `useFocusWithin`  | 悬浮态、元素命中检测、聚焦状态（表单校验样式）用它                    | [use-element-hover.md](references/use-element-hover.md)           |
| `useFps` / `useIdle` / `useGeolocation` / `usePageLeave` / `useParallax` | 性能面板、长时间无操作登出、定位、离开页面提示、视差效果用它          | [use-fps.md](references/use-fps.md)                               |
| `useKeyModifier` / `useMagicKeys`                                        | 组合键（Ctrl+S）用 useMagicKeys 读按下状态，单修饰键用 useKeyModifier | [use-key-modifier.md](references/use-key-modifier.md)             |
| `useMouse` / `useMousePressed` / `usePointer`                            | 全局鼠标位置、按键状态、指针事件用它们，返回值是 ref，直接绑样式      | [use-mouse.md](references/use-mouse.md)                           |
| `usePointerLock` / `usePointerSwipe` / `useSwipe`                        | 3D 场景锁指针、手势滑动切页用它，需判断 isSupported                   | [use-pointer-lock.md](references/use-pointer-lock.md)             |
| `useScrollLock` / `useInfiniteScroll`                                    | 弹窗打开锁背景滚动用 useScrollLock                                    | [use-scroll-lock.md](references/use-scroll-lock.md)               |
| `useScroll` / `useWindowScroll`                                          | 元素内滚动用 useScroll(el) 读 x/y，整页滚动用 useWindowScroll         | [use-scroll.md](references/use-scroll.md)                         |
| `useSpeechRecognition` / `useSpeechSynthesis` / `useTextareaAutosize`    | 语音识别、朗读、自适应高度文本域用它                                  | [use-speech-recognition.md](references/use-speech-recognition.md) |

## Array 数组

| 组件 / API                                                                                   | 用途摘要                                                        | 文件                                                  |
| -------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ----------------------------------------------------- |
| `useArrayEvery` / `useArraySome` / `useArrayIncludes` / `useArrayJoin`                       | 全选态判断、包含判断、拼接展示用它们，避免在模板里写 every      | [use-array-every.md](references/use-array-every.md)   |
| `useArrayFilter` / `useArrayMap` / `useArrayFind` / `useArrayFindIndex` / `useArrayFindLast` | 需要对响应式数组做派生查询时用，返回 ComputedRef，模板直接消费  | [use-array-filter.md](references/use-array-filter.md) |
| `useArrayReduce` / `useArrayUnique` / `useArrayDifference`                                   | 聚合统计、去重、差集运算用它们                                  | [use-array-reduce.md](references/use-array-reduce.md) |
| `useSorted`                                                                                  | 需要保持源数组不变的有序视图时用，配合 compare 与 reactive 开关 | [use-sorted.md](references/use-sorted.md)             |

## Browser 浏览器

| 组件 / API                                                      | 用途摘要                                                                                           | 文件                                                                |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `useBroadcastChannel`                                           | 多标签页同步用 post + data 监听，注意会收到自己发的消息，先判 isSupported                          | [use-broadcast-channel.md](references/use-broadcast-channel.md)     |
| `useBreakpoints` / `useMediaQuery`                              | 响应式断点用 useBreakpoints（greater('md')），单条件用 useMediaQuery                               | [use-breakpoints.md](references/use-breakpoints.md)                 |
| `useBrowserLocation` / `usePerformanceObserver` / `useMemory`   | 读地址、采集性能指标、读内存信息用它                                                               | [use-browser-location.md](references/use-browser-location.md)       |
| `useClipboard` / `useClipboardItems`                            | 复制文本用 useClipboard({ legacy: true })，读 isSupported 决定是否显示按钮，copy() 后看 copied     | [use-clipboard.md](references/use-clipboard.md)                     |
| `useColorMode` / `useDark` / `usePreferredDark`                 | 主题切换用 useColorMode（含持久化与系统跟随）                                                      | [use-color-mode.md](references/use-color-mode.md)                   |
| `useCssVar` / `useStyleTag` / `useScriptTag` / `useCssSupports` | 读写 CSS 变量用 useCssVar，动态注入样式/脚本用 useStyleTag/useScriptTag，特性检测用 useCssSupports | [use-css-var.md](references/use-css-var.md)                         |
| `useEventListener`                                              | 所有 DOM/窗口/元素事件统一用它，组件销毁自动解绑，target 可为 ref                                  | [use-event-listener.md](references/use-event-listener.md)           |
| `useFullscreen` / `useTextDirection`                            | 全屏播放/演示用 useFullscreen，enter()/exit()/isFullscreen                                         | [use-fullscreen.md](references/use-fullscreen.md)                   |
| `useImage` / `useMediaControls` / `useWebNotification`          | 图片加载状态、音视频控制、系统通知用它                                                             | [use-image.md](references/use-image.md)                             |
| `usePermission` / `useBluetooth` / `useShare` / `useEyeDropper` | 能力检测类，先读 isSupported，再决定按钮是否可用                                                   | [use-permission.md](references/use-permission.md)                   |
| `useScreenOrientation`                                          | 横竖屏与角度，锁定方向需全屏且在用户手势中调用并 catch                                             | [use-screen-orientation.md](references/use-screen-orientation.md)   |
| `usePreferredLanguages` / `usePreferredContrast`                | 读语言偏好做默认语言、读对比度偏好切高对比主题                                                     | [use-preferred-languages.md](references/use-preferred-languages.md) |
| `useTextSelection` / `useObjectUrl` / `useFileDialog`           | 选中文本工具条、预览本地文件用 useObjectUrl（自动 revokeObjectURL）、选择文件用 useFileDialog      | [use-text-selection.md](references/use-text-selection.md)           |
| `useTitle` / `useFavicon`                                       | 路由级页面标题、动态角标图标用它                                                                   | [use-title.md](references/use-title.md)                             |
| `useToggle`                                                     | 布尔开关（弹窗显隐）用它，const [open, toggle] = useToggle()                                       | [use-toggle.md](references/use-toggle.md)                           |
| `useUrlSearchParams`                                            | 筛选/分页同步到地址栏，值全是字符串要显式转型，配合 removeNullishValues 清理空值                   | [use-url-search-params.md](references/use-url-search-params.md)     |
| `useWebWorker` / `useWebWorkerFn` / `useFileSystemAccess`       | 重计算丢到 Worker 用 useWebWorkerFn，需要复用 worker 实例用 useWebWorker                           | [use-web-worker.md](references/use-web-worker.md)                   |

## Time 时间

| 组件 / API                      | 用途摘要                                                                | 文件                                                |
| ------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------- |
| `useDateFormat`                 | 时间格式化用它，useDateFormat(now, 'YYYY-MM-DD HH:mm') 返回 ComputedRef | [use-date-format.md](references/use-date-format.md) |
| `useNow`                        | 需要驱动相对时间或倒计时刷新时配合使用，给 interval 控制频率            | [use-now-1.md](references/use-now-1.md)             |
| `useTimeAgo` / `useTimeAgoIntl` | 展示"3 分钟前"用 useTimeAgo，需要多语言用 useTimeAgoIntl 并传 locales   | [use-time-ago.md](references/use-time-ago.md)       |

## Network 网络

| 组件 / API                        | 用途摘要                                                                                              | 文件                                                  |
| --------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `useEventSource` / `useWebSocket` | 服务端推送用 useEventSource，双向实时通信用 useWebSocket，配 autoReconnect 与 onConnected             | [use-event-source.md](references/use-event-source.md) |
| `useFetch`                        | 只适合简单 GET（配置加载、字典拉取），await useFetch(url).json() 或配 immediate: false 手动 execute() | [use-fetch.md](references/use-fetch.md)               |

## Animation 动画 / 定时

| 组件 / API                                  | 用途摘要                                                                       | 文件                                          |
| ------------------------------------------- | ------------------------------------------------------------------------------ | --------------------------------------------- |
| `useInterval` / `useIntervalFn`             | 轮询用 useIntervalFn（返回 pause/resume/isActive），只读计数器用 useInterval   | [use-interval.md](references/use-interval.md) |
| `useNow` / `useTimestamp`                   | 实时时钟、相对时间刷新用 useNow({ interval: 1000 })，只要时间戳用 useTimestamp | [use-now.md](references/use-now.md)           |
| `useRafFn` / `useTransition` / `useAnimate` | 逐帧动画用 useRafFn，数值补间用 useTransition，Web Animations 用 useAnimate    | [use-raf-fn.md](references/use-raf-fn.md)     |
| `useTimeout` / `useTimeoutFn`               | 延时执行用 useTimeoutFn（返回 start/stop），只读倒计时用 useTimeout            | [use-timeout.md](references/use-timeout.md)   |
| `useTween`                                  | 生成 0~1 补间进度（duration 用毫秒），再插值到 transform/opacity               | [use-tween.md](references/use-tween.md)       |

## 扩展包

| 组件 / API                                                                                                                                                          | 用途摘要                                                                                   | 文件                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| `@vueuse/integrations` / `useAxios` / `useCookies` / `useJwt` / `useFuse` / `useSortable` / `useQRCode` / `useFocusTrap` / `useNProgress` / `useDrauu` / `useSound` | 复用已有实例（axios、fuse、sortable 等）时用，如 useAxios(instance) 保持拦截器一致         | [vueuse-integrations.md](references/vueuse-integrations.md) |
| `@vueuse/motion` / `useMotion` / `useMotionControls` / `useSpring` / `useReducedMotion`                                                                             | 声明式动效用 useMotion 配 variants，需要 prefers-reduced-motion 适配时用 useReducedMotion  | [vueuse-motion.md](references/vueuse-motion.md)             |
| `@vueuse/router` / `useRouteQuery` / `useRouteParams` / `useRouteHash`                                                                                              | 把路由 query/params/hash 当响应式状态读写，useRouteQuery('page', 1, { transform: Number }) | [vueuse-router.md](references/vueuse-router.md)             |

## Watch 监听

| 组件 / API                                       | 用途摘要                                                                                                      | 文件                                                    |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `watchDebounced` / `watchThrottled`              | 搜索输入、窗口尺寸等高频变更用 watchDebounced(src, fn, { debounce: 300 })                                     | [watch-debounced.md](references/watch-debounced.md)     |
| `watchDeep` / `watchImmediate` / `watchOnce`     | 语义化替代 { deep: true }/{ immediate: true }/一次性监听                                                      | [watch-deep.md](references/watch-deep.md)               |
| `watchPausable` / `watchTriggerable`             | 需要临时暂停监听用 watchPausable（pause/resume），需要手动触发一次用 watchTriggerable                         | [watch-pausable.md](references/watch-pausable.md)       |
| `watchWithFilter` / `watchArray` / `watchAtMost` | 自定义过滤条件用 watchWithFilter，监听数组增删用 watchArray（拿到 added/removed），限制触发次数用 watchAtMost | [watch-with-filter.md](references/watch-with-filter.md) |
| `whenever` / `until`                             | 条件成立才执行副作用用 whenever(cond, fn)                                                                     | [whenever.md](references/whenever.md)                   |
