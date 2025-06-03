import { z } from "zod";
import {
  withAuth,
  withValidation,
  withMiddleware,
  NotFoundError,
} from "./api-error-handler";
import { success, created, paginated, noContent } from "./api-response-handler";

// 快速创建需要身份验证的GET API
export function createAuthenticatedGET(handler) {
  return withAuth(handler);
}

// 快速创建需要身份验证和验证的POST API
export function createAuthenticatedPOST(schema, handler) {
  return withMiddleware(withAuth, withValidation(schema))(handler);
}

// 快速创建需要身份验证和验证的PUT API
export function createAuthenticatedPUT(schema, handler) {
  return withMiddleware(withAuth, withValidation(schema))(handler);
}

// 快速创建需要身份验证的DELETE API
export function createAuthenticatedDELETE(handler) {
  return withAuth(handler);
}

// 检查资源所有权的助手函数
export async function checkResourceOwnership(
  resourceId,
  userId,
  prismaModel,
  resourceName = "资源"
) {
  const resource = await prismaModel.findFirst({
    where: {
      id: resourceId,
      userId: userId,
    },
  });

  if (!resource) {
    throw new NotFoundError(`${resourceName}不存在或无权访问`);
  }

  return resource;
}

// 分页助手函数
export function parsePagination(searchParams) {
  const page = parseInt(searchParams.get("page") || "1");
  const limit = Math.min(parseInt(searchParams.get("limit") || "10"), 100);
  const skip = (page - 1) * limit;

  return { page, limit, skip };
}

// 搜索助手函数
export function parseSearch(searchParams, searchFields = []) {
  const search = searchParams.get("search") || "";

  if (!search || searchFields.length === 0) {
    return {};
  }

  return {
    OR: searchFields.map((field) => ({
      [field]: { contains: search, mode: "insensitive" },
    })),
  };
}

// 分页响应助手函数 - 使用新的响应格式
export function createPaginatedResponse(data, total, page, limit) {
  return paginated(data, total, page, limit);
}

// 成功响应助手函数 - 使用新的响应格式
export function createSuccessResponse(data = {}, message = "操作成功") {
  if (Object.keys(data).length === 0) {
    return noContent({ message });
  }
  return success(data, { message });
}

// 常用验证模式
export const commonSchemas = {
  // ID验证
  id: z.object({
    id: z.string().uuid("无效的ID格式"),
  }),

  // 分页验证
  pagination: z.object({
    page: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).max(100).default(10),
  }),

  // 标题描述验证
  titleDescription: z.object({
    title: z.string().min(1, "标题不能为空").max(100, "标题过长"),
    description: z.string().max(500, "描述过长").optional(),
  }),
};

// CRUD 操作助手
export class CRUDHelper {
  constructor(prismaModel, modelName) {
    this.model = prismaModel;
    this.modelName = modelName;
  }

  // 创建列表查询API
  createListAPI(searchFields = [], allowedFilters = []) {
    return createAuthenticatedGET(async function (request) {
      const { searchParams } = new URL(request.url);
      const { page, limit, skip } = parsePagination(searchParams);
      const searchCondition = parseSearch(searchParams, searchFields);

      // 构建过滤条件
      const filters = {};
      allowedFilters.forEach((field) => {
        const value = searchParams.get(field);
        if (value) {
          filters[field] = value;
        }
      });

      const where = {
        userId: request.session.user.id,
        ...searchCondition,
        ...filters,
      };

      const [items, total] = await Promise.all([
        this.model.findMany({
          where,
          orderBy: { updatedAt: "desc" },
          skip,
          take: limit,
        }),
        this.model.count({ where }),
      ]);

      return paginated(items, total, page, limit);
    });
  }

  // 创建获取单个资源API
  createGetAPI(include = {}) {
    return createAuthenticatedGET(
      async function (request, { params }) {
        const resource = await checkResourceOwnership(
          params.id,
          request.session.user.id,
          this.model,
          this.modelName
        );

        if (Object.keys(include).length > 0) {
          const fullResource = await this.model.findUnique({
            where: { id: params.id },
            include,
          });
          return success(fullResource);
        }

        return success(resource);
      }.bind(this)
    );
  }

  // 创建删除API
  createDeleteAPI() {
    return createAuthenticatedDELETE(
      async function (request, { params }) {
        await checkResourceOwnership(
          params.id,
          request.session.user.id,
          this.model,
          this.modelName
        );

        await this.model.delete({
          where: { id: params.id },
        });

        return noContent({ message: `${this.modelName}删除成功` });
      }.bind(this)
    );
  }

  // 创建创建API
  createCreateAPI(schema) {
    return createAuthenticatedPOST(
      schema,
      async function (request) {
        const data = {
          ...request.validatedData,
          userId: request.session.user.id,
        };

        const resource = await this.model.create({ data });

        return created(resource, { message: `${this.modelName}创建成功` });
      }.bind(this)
    );
  }

  // 创建更新API
  createUpdateAPI(schema) {
    return withMiddleware(
      withAuth,
      withValidation(schema)
    )(
      async function (request, { params }) {
        await checkResourceOwnership(
          params.id,
          request.session.user.id,
          this.model,
          this.modelName
        );

        const resource = await this.model.update({
          where: { id: params.id },
          data: request.validatedData,
        });

        return success(resource, { message: `${this.modelName}更新成功` });
      }.bind(this)
    );
  }
}
