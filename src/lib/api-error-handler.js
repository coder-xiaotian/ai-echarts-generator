import { NextResponse } from "next/server";
import { z } from "zod";

// 自定义错误类
export class APIError extends Error {
  constructor(message, statusCode = 500, code = null) {
    super(message);
    this.name = "APIError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

// 常用错误类型
export class AuthError extends APIError {
  constructor(message = "请先登录") {
    super(message, 401, "AUTH_ERROR");
  }
}

export class NotFoundError extends APIError {
  constructor(message = "资源不存在") {
    super(message, 404, "NOT_FOUND");
  }
}

export class ValidationError extends APIError {
  constructor(message = "请求参数错误") {
    super(message, 400, "VALIDATION_ERROR");
  }
}

export class RateLimitError extends APIError {
  constructor(message = "请求过于频繁") {
    super(message, 429, "RATE_LIMIT");
  }
}

export class ForbiddenError extends APIError {
  constructor(message = "权限不足") {
    super(message, 403, "FORBIDDEN");
  }
}

// 统一响应格式函数
function createErrorResponse(message, status, code = null) {
  return NextResponse.json(
    {
      success: false,
      message,
      ...(code && { code }),
      timestamp: new Date().toISOString(),
    },
    { status }
  );
}

// 错误日志记录函数
async function logError(error, request, session = null) {
  try {
    const { prisma } = await import("@/lib/db");

    await prisma.usageLog.create({
      data: {
        userId: session?.user?.id || null,
        action: "api_error",
        success: false,
        errorMessage: error.message,
        processingTime: 0,
        ip: request.headers.get("x-forwarded-for") || "unknown",
        userAgent: request.headers.get("user-agent") || "unknown",
        requestData: {
          url: request.url,
          method: request.method,
          errorCode: error.code,
          statusCode: error.statusCode,
        },
      },
    });
  } catch (logError) {
    // 日志记录失败时只打印到控制台，不影响主流程
    console.error("错误日志记录失败:", logError);
  }
}

// 错误处理中间件
export function withErrorHandler(handler) {
  return async function errorWrappedHandler(request, context) {
    const startTime = Date.now();
    let session = null;

    try {
      return await handler(request, context);
    } catch (error) {
      console.log("error", error);
      // 尝试获取session信息用于日志记录
      try {
        if (request.session) {
          session = request.session;
        }
      } catch {}

      // 记录错误日志
      await logError(error, request, session);

      console.error("API错误:", {
        url: request.url,
        method: request.method,
        error: error.message,
        stack: error.stack,
      });

      // Zod验证错误
      if (error instanceof z.ZodError) {
        return createErrorResponse("参数验证失败", 400, "VALIDATION_ERROR");
      }

      // 自定义API错误
      if (error instanceof APIError) {
        return createErrorResponse(error.message, error.statusCode, error.code);
      }

      // Prisma错误处理
      if (error.code === "P2002") {
        return createErrorResponse("数据已存在", 409, "DUPLICATE_ERROR");
      }

      if (error.code === "P2025") {
        return createErrorResponse("数据不存在", 404, "NOT_FOUND");
      }

      // 未知错误
      return createErrorResponse("服务器内部错误", 500, "INTERNAL_ERROR");
    }
  };
}

// 异步错误处理装饰器
export function asyncHandler(fn) {
  return withErrorHandler(fn);
}

// 验证中间件
export function withValidation(schema) {
  return function (handler) {
    return withErrorHandler(async function validationWrappedHandler(
      request,
      context
    ) {
      let body;
      try {
        body = await request.json();
      } catch {
        throw new ValidationError("请求体格式错误");
      }

      const validatedData = schema.parse(body);
      // 将验证后的数据附加到request对象上
      request.validatedData = validatedData;

      return await handler(request, context);
    });
  };
}

// 身份验证中间件
export function withAuth(handler) {
  return withErrorHandler(async function authWrappedHandler(request, context) {
    const { getServerSession } = await import("next-auth");
    const { authOptions } = await import("@/lib/auth");

    const session = await getServerSession(authOptions);

    if (!session?.user) {
      throw new AuthError();
    }

    // 将session附加到request对象上
    request.session = session;

    return await handler(request, context);
  });
}

// 组合中间件
export function withMiddleware(...middlewares) {
  return function (handler) {
    return middlewares.reduceRight(
      (wrappedHandler, middleware) => middleware(wrappedHandler),
      handler
    );
  };
}
