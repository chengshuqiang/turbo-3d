/**
 * 登录页专用文案与表单校验规则。
 * 邮箱、密码长度边界统一来自 @3d-studio/shared，避免与认证服务校验不一致。
 */

import type { FormRules } from 'element-plus'
import { AUTH_PASSWORD_MAX_BYTES, AUTH_PASSWORD_MIN_LENGTH } from '@3d-studio/shared'

/**
 * 密码输入框的字符上限。
 * 服务端按 UTF-8 字节数（AUTH_PASSWORD_MAX_BYTES）校验，这里用同一上限做输入提示，
 * 避免在页面里再维护一份 72 这类魔法值。
 */
export const AUTH_PASSWORD_MAX_LENGTH = AUTH_PASSWORD_MAX_BYTES

export const AUTH_TITLE_LOGIN = '登录到 3D Studio'
export const AUTH_TITLE_REGISTER = '创建本地账户'
export const AUTH_SUBMIT_LOGIN = '登录'
export const AUTH_SUBMIT_REGISTER = '创建账户'
export const AUTH_PLACEHOLDER_EMAIL = 'name@example.com'
export const AUTH_PLACEHOLDER_PASSWORD = `至少 ${AUTH_PASSWORD_MIN_LENGTH} 个字符`

/** Element Plus 表单校验规则。 */
export const AUTH_FORM_RULES: FormRules = {
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入有效邮箱', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    {
      min: AUTH_PASSWORD_MIN_LENGTH,
      message: `密码至少需要 ${AUTH_PASSWORD_MIN_LENGTH} 个字符`,
      trigger: 'blur',
    },
    {
      max: AUTH_PASSWORD_MAX_LENGTH,
      message: `密码不能超过 ${AUTH_PASSWORD_MAX_LENGTH} 个字符`,
      trigger: 'blur',
    },
  ],
}
