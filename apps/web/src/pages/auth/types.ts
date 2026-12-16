/** 登录页专属类型。 */

import type { Ref } from 'vue'
import type { AuthFormMode } from '../../types'

/** 登录页表单状态（邮箱/密码）。 */
export interface AuthFormModel {
  email: string
  password: string
}

/** 登录页表单钩子的返回值。 */
export interface AuthFormApi {
  form: AuthFormModel
  mode: Ref<AuthFormMode>
  isRegistering: Readonly<Ref<boolean>>
  title: Readonly<Ref<string>>
  submitText: Readonly<Ref<string>>
  submit: () => Promise<void>
  toggleMode: () => void
}
