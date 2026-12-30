import { API_PREFIX } from '@3d-studio/shared'
import { z } from 'zod'
import { SERVICE_NAME, SERVICE_VERSION } from '@/common/constant'
import { authCredentialsSchema } from '@/modules/auth/dto/auth-dto'
import {
  cameraSchema,
  createProjectSchema,
  sceneGroupSchema,
  sceneObjectSchema,
  updateProjectSchema,
} from '@/modules/projects/dto/project-dto'
import { createGenerationTaskSchema } from '@/modules/projects/dto/generation-dto'

const uuidSchema = z.uuid()
const timestampSchema = z.iso.datetime()

const projectSummarySchema = z.strictObject({
  id: uuidSchema,
  name: z.string(),
  description: z.string(),
  objectCount: z.number().int().nonnegative(),
  visibility: z.enum(['private', 'public']),
  ownedByMe: z.boolean(),
  createdAt: timestampSchema,
  updatedAt: timestampSchema,
})

const projectResponseSchema = projectSummarySchema.extend({
  objects: z.array(sceneObjectSchema),
  groups: z.array(sceneGroupSchema),
  camera: cameraSchema.nullable(),
})

const projectListResponseSchema = z.strictObject({
  items: z.array(projectSummarySchema),
  total: z.number().int().nonnegative(),
  limit: z.number().int().positive(),
  offset: z.number().int().nonnegative(),
})

const authUserSchema = z.strictObject({
  id: uuidSchema,
  email: z.email(),
  createdAt: timestampSchema,
})

const authSessionSchema = z.strictObject({
  user: authUserSchema,
  csrfToken: z.string(),
})

const csrfTokenSchema = z.strictObject({ csrfToken: z.string() })
const assetResponseSchema = z.strictObject({
  id: uuidSchema,
  format: z.enum(['glb', 'png', 'jpeg']),
  size: z.number().int().positive(),
})
const generationTaskResponseSchema = z.strictObject({
  id: uuidSchema,
  status: z.literal('failed'),
  message: z.string(),
  createdAt: timestampSchema,
  sourceAssetIds: z.array(uuidSchema),
})
const errorResponseSchema = z.strictObject({
  error: z.strictObject({
    code: z.enum([
      'VALIDATION_ERROR',
      'NOT_FOUND',
      'PAYLOAD_TOO_LARGE',
      'MALFORMED_JSON',
      'INTERNAL_ERROR',
      'UNAUTHORIZED',
      'CONFLICT',
      'CSRF_INVALID',
      'RATE_LIMITED',
    ]),
    message: z.string(),
    details: z.array(z.strictObject({ path: z.string(), message: z.string() })).optional(),
    requestId: z.string().optional(),
  }),
})

const schemaRef = (name: string) => ({ $ref: `#/components/schemas/${name}` })
const jsonResponse = (description: string, schemaName: string) => ({
  description,
  content: { 'application/json': { schema: schemaRef(schemaName) } },
})
const errorResponses = {
  '400': jsonResponse('请求参数或文件格式校验失败', 'ApiErrorBody'),
  '401': jsonResponse('未登录或会话已失效', 'ApiErrorBody'),
  '403': jsonResponse('CSRF 校验失败', 'ApiErrorBody'),
  '404': jsonResponse('资源不存在或无权访问', 'ApiErrorBody'),
  '413': jsonResponse('请求体或文件超过大小限制', 'ApiErrorBody'),
  '429': jsonResponse('认证请求频率超限', 'ApiErrorBody'),
  '500': jsonResponse('服务器内部错误', 'ApiErrorBody'),
}
const sessionAndCsrf = [{ sessionCookie: [], csrfToken: [] }]
const sessionOnly = [{ sessionCookie: [] }]
const jsonBody = (schema: z.ZodType) => ({
  required: true,
  content: { 'application/json': { schema: z.toJSONSchema(schema) } },
})

export const API_OPENAPI_DOCUMENT = {
  openapi: '3.1.0',
  info: {
    title: '3D Studio Business API',
    version: SERVICE_VERSION,
    description: '由业务 API 的 Zod DTO 与响应结构生成。项目与资源请求均按当前服务端会话用户授权。',
  },
  servers: [{ url: API_PREFIX }],
  tags: [
    { name: 'Health' },
    { name: 'Auth' },
    { name: 'Projects' },
    { name: 'Project assets' },
    { name: 'Generation tasks' },
  ],
  paths: {
    '/openapi.json': {
      get: {
        tags: ['Health'],
        operationId: 'getBusinessOpenApi',
        summary: '获取此 API 的 OpenAPI 文档',
        responses: {
          '200': {
            description: 'OpenAPI 3.1 文档',
            content: { 'application/json': { schema: { type: 'object' } } },
          },
        },
      },
    },
    '/health': {
      get: {
        tags: ['Health'],
        operationId: 'getHealth',
        summary: '检查服务与本地 JSON 存储状态',
        responses: {
          '200': jsonResponse('服务和存储正常', 'HealthResponse'),
          '503': jsonResponse('服务可运行但存储不可用', 'HealthResponse'),
        },
      },
    },
    '/auth/csrf': {
      get: {
        tags: ['Auth'],
        operationId: 'getCsrfToken',
        summary: '创建匿名会话并获取 CSRF token',
        responses: { '200': jsonResponse('CSRF token', 'CsrfTokenResponse') },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        operationId: 'register',
        summary: '注册并创建服务端会话',
        security: sessionAndCsrf,
        requestBody: jsonBody(authCredentialsSchema),
        responses: {
          '201': jsonResponse('账户创建成功', 'AuthSessionResponse'),
          '400': errorResponses['400'],
          '403': errorResponses['403'],
          '409': jsonResponse('邮箱已注册', 'ApiErrorBody'),
          '429': errorResponses['429'],
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        operationId: 'login',
        summary: '登录并创建服务端会话',
        security: sessionAndCsrf,
        requestBody: jsonBody(authCredentialsSchema),
        responses: {
          '200': jsonResponse('登录成功', 'AuthSessionResponse'),
          '400': errorResponses['400'],
          '401': errorResponses['401'],
          '403': errorResponses['403'],
          '429': errorResponses['429'],
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        operationId: 'logout',
        summary: '销毁当前服务端会话',
        security: sessionAndCsrf,
        responses: {
          '204': { description: '会话已销毁' },
          '403': errorResponses['403'],
        },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        operationId: 'getCurrentSession',
        summary: '恢复当前登录会话',
        security: sessionOnly,
        responses: {
          '200': jsonResponse('当前用户和 CSRF token', 'AuthSessionResponse'),
          '401': errorResponses['401'],
        },
      },
    },
    '/projects': {
      get: {
        tags: ['Projects'],
        operationId: 'listProjects',
        summary: '分页列出项目',
        description:
          '`scope=own`（默认）只返回当前用户的项目；`scope=visible` 额外返回其他用户设为公开的项目；`scope=public` 只返回所有用户的公开项目。当用户没有任何项目时，服务端会幂等创建包含可编辑 3D 汽车部件的默认项目后再返回列表。',
        security: sessionOnly,
        parameters: [
          {
            name: 'limit',
            in: 'query',
            schema: { type: 'integer', minimum: 1, maximum: 200, default: 20 },
          },
          { name: 'offset', in: 'query', schema: { type: 'integer', minimum: 0, default: 0 } },
          {
            name: 'scope',
            in: 'query',
            schema: { type: 'string', enum: ['own', 'visible', 'public'], default: 'own' },
          },
        ],
        responses: {
          '200': jsonResponse('分页项目摘要', 'ProjectListResponse'),
          '400': errorResponses['400'],
          '401': errorResponses['401'],
        },
      },
      post: {
        tags: ['Projects'],
        operationId: 'createProject',
        summary: '创建项目',
        security: sessionAndCsrf,
        requestBody: jsonBody(createProjectSchema),
        responses: {
          '201': jsonResponse('项目已创建', 'Project'),
          '400': errorResponses['400'],
          '401': errorResponses['401'],
          '403': errorResponses['403'],
        },
      },
    },
    '/projects/{id}': {
      parameters: [
        {
          name: 'id',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      get: {
        tags: ['Projects'],
        operationId: 'getProject',
        summary: '读取项目（自己的或他人公开的项目）',
        security: sessionOnly,
        responses: {
          '200': jsonResponse('完整项目场景', 'Project'),
          '401': errorResponses['401'],
          '404': errorResponses['404'],
        },
      },
      put: {
        tags: ['Projects'],
        operationId: 'updateProject',
        summary: '更新当前用户项目',
        security: sessionAndCsrf,
        requestBody: jsonBody(updateProjectSchema),
        responses: {
          '200': jsonResponse('项目已更新', 'Project'),
          '400': errorResponses['400'],
          '401': errorResponses['401'],
          '403': errorResponses['403'],
          '404': errorResponses['404'],
        },
      },
      delete: {
        tags: ['Projects'],
        operationId: 'deleteProject',
        summary: '删除项目及其资源',
        security: sessionAndCsrf,
        responses: {
          '204': { description: '项目已删除' },
          '401': errorResponses['401'],
          '403': errorResponses['403'],
          '404': errorResponses['404'],
        },
      },
    },
    '/projects/{id}/duplicate': {
      parameters: [
        {
          name: 'id',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      post: {
        tags: ['Projects'],
        operationId: 'duplicateProject',
        summary: '复制当前用户项目',
        description:
          '复制项目场景与关联资源文件。副本使用新的项目 ID 和独立资源目录，名称追加“副本”。',
        security: sessionAndCsrf,
        responses: {
          '201': jsonResponse('项目副本已创建', 'Project'),
          '401': errorResponses['401'],
          '403': errorResponses['403'],
          '404': errorResponses['404'],
        },
      },
    },
    '/projects/{id}/assets': {
      parameters: [
        {
          name: 'id',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      post: {
        tags: ['Project assets'],
        operationId: 'uploadProjectAsset',
        summary: '上传项目资源（GLB、PNG 或 JPEG）',
        description:
          '服务端会校验实际文件结构。GLB 最大 20 MiB；PNG/JPEG 单张最大 10 MiB；项目资源按所属用户授权。',
        security: sessionAndCsrf,
        requestBody: {
          required: true,
          content: {
            'model/gltf-binary': { schema: { type: 'string', format: 'binary' } },
            'image/png': { schema: { type: 'string', format: 'binary' } },
            'image/jpeg': { schema: { type: 'string', format: 'binary' } },
          },
        },
        responses: {
          '201': jsonResponse('资源已保存', 'SceneAssetResponse'),
          '400': errorResponses['400'],
          '401': errorResponses['401'],
          '403': errorResponses['403'],
          '404': errorResponses['404'],
          '413': errorResponses['413'],
        },
      },
    },
    '/projects/{id}/assets/{assetId}': {
      parameters: [
        {
          name: 'id',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
        {
          name: 'assetId',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      get: {
        tags: ['Project assets'],
        operationId: 'downloadProjectAsset',
        summary: '读取项目资源（自己的或他人公开的项目）',
        security: sessionOnly,
        responses: {
          '200': {
            description: '原始资源字节（GLB、PNG 或 JPEG）',
            content: {
              'model/gltf-binary': { schema: { type: 'string', format: 'binary' } },
              'image/png': { schema: { type: 'string', format: 'binary' } },
              'image/jpeg': { schema: { type: 'string', format: 'binary' } },
            },
          },
          '401': errorResponses['401'],
          '404': errorResponses['404'],
        },
      },
    },
    '/projects/{id}/generations': {
      parameters: [
        {
          name: 'id',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      post: {
        tags: ['Generation tasks'],
        operationId: 'createGenerationTask',
        summary: '校验三视图并创建生成任务',
        description:
          '当前没有配置真实 AI Provider。请求会创建可追踪的失败任务，不会生成或声称生成模型。',
        security: sessionAndCsrf,
        requestBody: jsonBody(createGenerationTaskSchema),
        responses: {
          '201': jsonResponse('任务已创建（当前状态为 failed，Provider 未配置）', 'GenerationTask'),
          '400': errorResponses['400'],
          '401': errorResponses['401'],
          '403': errorResponses['403'],
          '404': errorResponses['404'],
        },
      },
    },
    '/projects/{id}/generations/{taskId}': {
      parameters: [
        {
          name: 'id',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
        {
          name: 'taskId',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      get: {
        tags: ['Generation tasks'],
        operationId: 'getGenerationTask',
        summary: '读取任务状态',
        security: sessionOnly,
        responses: {
          '200': jsonResponse('生成任务状态', 'GenerationTask'),
          '401': errorResponses['401'],
          '404': errorResponses['404'],
        },
      },
    },
  },
  components: {
    securitySchemes: {
      sessionCookie: {
        type: 'apiKey',
        in: 'cookie',
        name: '3d-studio.sid',
        description: '由服务端创建的 HttpOnly 会话 Cookie。',
      },
      csrfToken: {
        type: 'apiKey',
        in: 'header',
        name: 'x-csrf-token',
        description: '先通过 /auth/csrf 获取；只用于写请求。',
      },
    },
    schemas: {
      AuthCredentials: z.toJSONSchema(authCredentialsSchema),
      CreateProjectInput: z.toJSONSchema(createProjectSchema),
      UpdateProjectInput: z.toJSONSchema(updateProjectSchema),
      SceneObject: z.toJSONSchema(sceneObjectSchema),
      SceneGroup: z.toJSONSchema(sceneGroupSchema),
      CreateGenerationTaskInput: z.toJSONSchema(createGenerationTaskSchema),
      HealthResponse: z.toJSONSchema(
        z.strictObject({
          status: z.enum(['ok', 'degraded']),
          version: z.string(),
          uptimeSeconds: z.number(),
          timestamp: timestampSchema,
          storage: z.enum(['ok', 'error']),
        }),
      ),
      CsrfTokenResponse: z.toJSONSchema(csrfTokenSchema),
      AuthSessionResponse: z.toJSONSchema(authSessionSchema),
      ProjectSummary: z.toJSONSchema(projectSummarySchema),
      ProjectListResponse: z.toJSONSchema(projectListResponseSchema),
      Project: z.toJSONSchema(projectResponseSchema),
      SceneAssetResponse: z.toJSONSchema(assetResponseSchema),
      GenerationTask: z.toJSONSchema(generationTaskResponseSchema),
      ApiErrorBody: z.toJSONSchema(errorResponseSchema),
    },
  },
  'x-service-name': SERVICE_NAME,
}
