import { API_PREFIX } from '@3d-studio/shared'
import { AUTH_ROUTE, JWKS_SEGMENT } from '@/common/constant'

const AUTH_PATH = `${API_PREFIX}${AUTH_ROUTE}`
const tokenResponse = {
  type: 'object',
  required: ['user', 'accessToken', 'expiresIn'],
  properties: {
    user: {
      type: 'object',
      required: ['id', 'email', 'createdAt'],
      properties: {
        id: { type: 'string' },
        email: { type: 'string' },
        createdAt: { type: 'string' },
      },
    },
    accessToken: { type: 'string', description: '已包含 Bearer 前缀' },
    expiresIn: { type: 'integer', description: 'Access Token 有效期（秒）' },
  },
} as const

/** 认证服务 OpenAPI 文档：与路由和 DTO 保持一致。 */
export const AUTH_OPENAPI_DOCUMENT = {
  openapi: '3.1.0',
  info: {
    title: '3D Studio Auth API',
    version: '0.1.0',
    description: '注册、登录、刷新、登出与 JWKS 公钥分发。',
  },
  servers: [{ url: '/' }],
  paths: {
    [`${AUTH_PATH}/register`]: {
      post: {
        summary: '注册并直接登录',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: { email: { type: 'string' }, password: { type: 'string' } },
              },
            },
          },
        },
        responses: {
          201: { description: '注册成功，返回 Access Token 并下发 Refresh Cookie' },
          400: { description: '参数不合法' },
          429: { description: '尝试次数过多' },
        },
      },
    },
    [`${AUTH_PATH}/login`]: {
      post: {
        summary: '登录',
        responses: {
          200: {
            description: '登录成功',
            content: { 'application/json': { schema: tokenResponse } },
          },
          401: { description: '邮箱或密码错误' },
          429: { description: '尝试次数过多' },
        },
      },
    },
    [`${AUTH_PATH}/refresh`]: {
      post: {
        summary: '轮换刷新令牌并返回新的 Access Token',
        responses: {
          200: {
            description: '刷新成功',
            content: { 'application/json': { schema: tokenResponse } },
          },
          401: { description: '刷新令牌无效或已撤销' },
          403: { description: '来源校验失败' },
        },
      },
    },
    [`${AUTH_PATH}/logout`]: {
      post: {
        summary: '撤销当前令牌族并清除 Cookie',
        responses: { 200: { description: '登出成功' } },
      },
    },
    [`${AUTH_PATH}/me`]: {
      get: {
        summary: '返回当前用户资料',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: '当前用户' }, 401: { description: '未登录或令牌过期' } },
      },
    },
    [`${AUTH_PATH}${JWKS_SEGMENT}`]: {
      get: {
        summary: 'JWKS 公钥集合',
        responses: { 200: { description: 'RSA 公钥列表' } },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
  },
} as const
