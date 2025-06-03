import { NextResponse } from "next/server";

// 统一响应格式
function createApiResponse(data, options = {}) {
  const {
    status = 200,
    message = null,
    code = null,
    pagination = null,
    meta = null,
  } = options;

  const response = {
    success: status < 400,
    ...(message && { message }),
    ...(code && { code }),
    ...(data && { data }),
    ...(pagination && { pagination }),
    ...(meta && { meta }),
    timestamp: new Date().toISOString(),
  };

  return NextResponse.json(response, { status });
}

// 成功响应
export function success(data = null, options = {}) {
  return createApiResponse(data, { status: 200, ...options });
}

// 创建成功响应
export function created(data = null, options = {}) {
  return createApiResponse(data, {
    status: 200,
    message: "创建成功",
    ...options,
  });
}

// 分页响应
export function paginated(items, total, page, limit, options = {}) {
  const pagination = {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    hasNext: page * limit < total,
    hasPrev: page > 1,
  };

  return createApiResponse(items, {
    pagination,
    message: `共找到 ${total} 条记录`,
    ...options,
  });
}

// 无内容响应
export function noContent(options = {}) {
  return createApiResponse(null, {
    status: 204,
    message: "操作成功",
    ...options,
  });
}

// 错误响应（由错误处理中间件使用）
export function error(message, status = 500, code = null) {
  return createApiResponse(null, {
    status,
    message,
    code,
  });
}

// API响应包装器 - 自动处理返回值
export function withResponse(handler) {
  return async function responseWrappedHandler(request, context) {
    const result = await handler(request, context);

    // 如果已经是 NextResponse，直接返回
    if (result instanceof NextResponse) {
      return result;
    }

    // 如果是简单数据，包装成成功响应
    if (result !== undefined && result !== null) {
      return success(result);
    }

    // 如果是 null/undefined，返回无内容响应
    return noContent();
  };
}
