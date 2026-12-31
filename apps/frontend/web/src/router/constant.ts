/**
 * 路由路径与名称常量：跳转与参数解析共用一份，避免各处手写字符串。
 */

/** 首页：已上传/创建的场景画廊。 */
export const ROUTE_NAME_HOME = 'home'
/** 编辑页：`/editor/:id?`，缺省 id 表示尚未保存的新场景。 */
export const ROUTE_NAME_EDITOR = 'editor'
/** 只读查看页：`/view/:id`，用于查看他人公开的场景。 */
export const ROUTE_NAME_VIEWER = 'viewer'
/** 资源库：所有用户公开的场景，只读查看。 */
export const ROUTE_NAME_LIBRARY = 'library'

export const ROUTE_PATH_HOME = '/'
export const ROUTE_PATH_EDITOR = '/editor'
export const ROUTE_PATH_VIEWER = '/view'
export const ROUTE_PATH_LIBRARY = '/library'

/** 编辑页通过查询参数携带新建模板，例如 `/editor?template=car`。 */
export const EDITOR_TEMPLATE_QUERY_KEY = 'template'
