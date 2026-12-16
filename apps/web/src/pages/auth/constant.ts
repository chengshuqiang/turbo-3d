/**
 * 登录页专用常量与表单校验规则。
 * 长度上限与后端注册校验保持一致，避免前端放行后被服务端拒绝。
 */

import type { FormRules } from 'element-plus'

export const AUTH_EMAIL_MAX_LENGTH = 254
export const AUTH_PASSWORD_MIN_LENGTH = 12
export const AUTH_PASSWORD_MAX_LENGTH = 72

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
